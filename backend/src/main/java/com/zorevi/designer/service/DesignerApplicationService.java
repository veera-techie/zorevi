package com.zorevi.designer.service;

import com.zorevi.designer.dto.DesignerApplicationRequest;
import com.zorevi.designer.dto.DesignerApplicationResponse;
import com.zorevi.designer.dto.StoredApplicationFile;
import com.zorevi.designer.entity.DesignerApplicationEntity;
import com.zorevi.designer.entity.DesignerApplicationAccountLinkEntity;
import com.zorevi.designer.repository.DesignerApplicationAccountLinkRepository;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.service.UserAccountService;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;

import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DesignerApplicationService {
	private static final TypeReference<List<String>> SKILLS_TYPE = new TypeReference<>() {};
	private static final TypeReference<List<StoredApplicationFile>> FILES_TYPE = new TypeReference<>() {};

	private final DesignerApplicationRepository repository;
	private final DesignerApplicationAccountLinkRepository accountLinks;
	private final DesignerApplicationFileStorage fileStorage;
	private final JsonMapper objectMapper;
	private final JdbcTemplate jdbcTemplate;

	public DesignerApplicationService(
			DesignerApplicationRepository repository,
			DesignerApplicationAccountLinkRepository accountLinks,
			DesignerApplicationFileStorage fileStorage,
			JsonMapper objectMapper,
			JdbcTemplate jdbcTemplate) {
		this.repository = repository;
		this.accountLinks = accountLinks;
		this.fileStorage = fileStorage;
		this.objectMapper = objectMapper;
		this.jdbcTemplate = jdbcTemplate;
	}

	@Transactional(transactionManager = "transactionManager")
	public DesignerApplicationResponse submit(
			DesignerApplicationRequest request,
			MultipartFile governmentId,
			List<MultipartFile> certificates,
			List<MultipartFile> portfolioFiles,
			UserEntity user) {
		validate(request, governmentId, certificates);
		String normalizedEmail = UserAccountService.normalizeEmail(request.email());
		if (user != null && (!user.isEmailVerified()
				|| !UserAccountService.normalizeEmail(user.getEmail()).equals(normalizedEmail))) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN,
					"Verify and use the same email address as your account before submitting this application.");
		}
		if (repository.existsByEmailIgnoreCaseAndStatusIn(normalizedEmail,
				List.of("PENDING_REVIEW", "IN_REVIEW", "CHANGES_REQUESTED", "APPROVED"))) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
					"An application for this email is already under review or approved. Use the existing application instead.");
		}
		String applicationId = newApplicationId();
		try {
			List<StoredApplicationFile> attachments =
					fileStorage.save(applicationId, governmentId, certificates, portfolioFiles);
			DesignerApplicationEntity entity = new DesignerApplicationEntity(
					applicationId,
					request.fullName().trim(),
					request.phone().trim(),
					normalizedEmail,
					request.address().trim(),
					request.city().trim(),
					writeJson(request.skills().stream().map(String::trim).toList()),
					request.experience().trim(),
					request.startingPrice(),
					StringUtils.hasText(request.portfolioLink()) ? request.portfolioLink().trim() : null,
					writeJson(attachments),
					"PENDING_REVIEW",
					Instant.now());
			repository.saveAndFlush(entity);
			if (user != null) {
				var existingLink = accountLinks.findByApplicationId(applicationId);
				if (existingLink.isEmpty()) accountLinks.save(new DesignerApplicationAccountLinkEntity(applicationId, user.getId(), Instant.now()));
			}
			return toResponse(entity);
		} catch (IOException | RuntimeException exception) {
			fileStorage.deleteApplicationFiles(applicationId);
			throw exception instanceof ResponseStatusException statusException
					? statusException
					: new IllegalStateException("Could not save the designer application.", exception);
		}
	}

	@Transactional(transactionManager = "transactionManager", readOnly = true)
	public DesignerApplicationResponse get(String applicationId) {
		return repository.findById(applicationId)
				.map(this::toResponse)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
	}

	@Transactional(transactionManager = "transactionManager")
	public DesignerApplicationResponse update(String applicationId, DesignerApplicationRequest request, UserEntity user) {
		DesignerApplicationEntity application = repository.findById(applicationId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
		String status = application.getStatus().toUpperCase(java.util.Locale.ROOT);
		if (!List.of("PENDING_REVIEW", "CHANGES_REQUESTED", "IN_REVIEW").contains(status)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "This application can no longer be edited.");
		}
		validateEditableDetails(request);
		var existingLink = accountLinks.findByApplicationId(applicationId);
		if (existingLink.isPresent()) {
			if (user == null || !user.isEmailVerified() || !existingLink.get().getUserId().equals(user.getId())) {
				throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sign in with the verified account linked to this application to edit it.");
			}
			if (!UserAccountService.normalizeEmail(application.getEmail()).equals(UserAccountService.normalizeEmail(request.email()))) {
				throw new ResponseStatusException(HttpStatus.CONFLICT, "The email cannot be changed after the application is linked to an account.");
			}
		}
		application.updateDetails(request.fullName().trim(), request.phone().trim(),
				UserAccountService.normalizeEmail(request.email()), request.address().trim(), request.city().trim(),
				writeJson(request.skills().stream().map(String::trim).toList()), request.experience().trim(),
				request.startingPrice(), StringUtils.hasText(request.portfolioLink()) ? request.portfolioLink().trim() : null);
		return toResponse(repository.save(application));
	}

	private void validateEditableDetails(DesignerApplicationRequest request) {
		if (request == null
				|| !StringUtils.hasText(request.fullName()) || request.fullName().length() > 160
				|| !StringUtils.hasText(request.phone()) || request.phone().length() > 40
				|| !request.phone().matches("^[\\d\\s()-]{7,40}$")
				|| !StringUtils.hasText(request.email()) || request.email().length() > 320
				|| !request.email().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
				|| !StringUtils.hasText(request.address()) || request.address().length() > 2000
				|| !StringUtils.hasText(request.city()) || request.city().length() > 255
				|| request.skills() == null || request.skills().isEmpty()
				|| request.skills().stream().anyMatch(skill -> !StringUtils.hasText(skill) || skill.length() > 80)
				|| !StringUtils.hasText(request.experience()) || request.experience().length() > 255
				|| request.startingPrice() == null || request.startingPrice().signum() < 0
				|| (request.portfolioLink() != null && request.portfolioLink().length() > 2000)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check the application fields and try again.");
		}
	}

	private void validate(DesignerApplicationRequest request, MultipartFile governmentId, List<MultipartFile> certificates) {
		if (request == null
				|| !StringUtils.hasText(request.fullName())
				|| !StringUtils.hasText(request.phone())
				|| !StringUtils.hasText(request.email())
				|| !request.email().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
				|| !StringUtils.hasText(request.address())
				|| !StringUtils.hasText(request.city())
				|| request.skills() == null
				|| request.skills().isEmpty()
				|| request.skills().stream().anyMatch(skill -> !StringUtils.hasText(skill))
				|| !StringUtils.hasText(request.experience())
				|| request.startingPrice() == null
				|| request.startingPrice().signum() < 0
				|| governmentId == null || governmentId.isEmpty()
				|| certificates == null || certificates.stream().noneMatch(file -> file != null && !file.isEmpty())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Complete all required application fields.");
		}
	}

	private DesignerApplicationResponse toResponse(DesignerApplicationEntity entity) {
		List<String> skills = readJson(entity.getSkillsJson(), SKILLS_TYPE);
		List<StoredApplicationFile> files = readJson(entity.getAttachmentsJson(), FILES_TYPE);
		return new DesignerApplicationResponse(
				entity.getApplicationId(),
				entity.getFullName(),
				entity.getPhone(),
				entity.getEmail(),
				entity.getAddress(),
				entity.getCity(),
				skills,
				entity.getExperience(),
				entity.getStartingPrice(),
				entity.getPortfolioLink(),
				files.stream().filter(file -> file.category().equals("portfolio")).map(StoredApplicationFile::storageName).toList(),
				files.stream().filter(file -> file.category().equals("certificate")).map(StoredApplicationFile::storageName).toList(),
				files.stream().anyMatch(file -> file.category().equals("government-id")),
				entity.getStatus(),
				entity.getSubmittedAt());
	}

	String newApplicationId() {
		while (true) {
			Long sequenceValue = jdbcTemplate.queryForObject(
					"SELECT nextval('designer_application_short_id_seq')", Long.class);
			if (sequenceValue == null || sequenceValue < 0 || sequenceValue > 1_679_615L) {
				throw new IllegalStateException("The designer application ID sequence returned an invalid value.");
			}
			String suffix = Long.toString(sequenceValue, 36).toUpperCase(Locale.ROOT);
			String applicationId = "DSN-" + "0".repeat(4 - suffix.length()) + suffix;
			if (!repository.existsById(applicationId)) return applicationId;
		}
	}

	private String writeJson(Object value) {
		try {
			return objectMapper.writeValueAsString(value);
		} catch (JacksonException exception) {
			throw new IllegalStateException("Could not encode application details.", exception);
		}
	}

	private <T> T readJson(String value, TypeReference<T> type) {
		try {
			return objectMapper.readValue(value, type);
		} catch (JacksonException exception) {
			throw new IllegalStateException("Could not read saved application details.", exception);
		}
	}
}
