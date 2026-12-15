package com.zorevi.designer.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

class DesignerPortfolioFileStorageTest {
    @TempDir
    Path tempDir;

    @Test
    void savesNewFileBeforeResolvingIt() throws Exception {
        byte[] image = { 1, 2, 3 };
        DesignerPortfolioFileStorage storage =
                new DesignerPortfolioFileStorage(tempDir.resolve("uploads").toString());
        MockMultipartFile upload = new MockMultipartFile("file", "portfolio.jpg", "image/jpeg", image);

        String key = storage.save(UUID.randomUUID(), upload);

        assertArrayEquals(image, Files.readAllBytes(storage.resolve(key)));
    }
}
