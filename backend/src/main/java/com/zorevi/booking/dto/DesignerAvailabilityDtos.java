package com.zorevi.booking.dto;
import java.time.Instant; import java.time.LocalDate; import java.util.List;
import jakarta.validation.Valid; import jakarta.validation.constraints.Max; import jakarta.validation.constraints.Min; import jakarta.validation.constraints.NotNull; import jakarta.validation.constraints.Size;
public final class DesignerAvailabilityDtos {
 private DesignerAvailabilityDtos(){}
 public record WeeklyDay(@Min(1) @Max(7) int dayOfWeek,boolean enabled,String startTime,String endTime,String breakStart,String breakEnd){}
 public record ReplaceWeeklyScheduleRequest(@NotNull @Size(min=7,max=7) List<@Valid WeeklyDay> days){}
 public record WeeklyDayResponse(int dayOfWeek,boolean enabled,String startTime,String endTime,String breakStart,String breakEnd,Instant updatedAt){}
 public record ExceptionRequest(boolean unavailable,String startTime,String endTime,String breakStart,String breakEnd,@Size(max=500) String note){}
 public record ExceptionResponse(LocalDate date,boolean unavailable,String startTime,String endTime,String breakStart,String breakEnd,String note,Instant updatedAt){}
 public record AvailabilityResponse(boolean vacationMode,List<WeeklyDayResponse> weeklySchedule,List<ExceptionResponse> exceptions){}
 public record VacationModeRequest(boolean enabled){}
}
