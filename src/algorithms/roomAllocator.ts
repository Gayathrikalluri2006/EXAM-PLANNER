import type {
  Classroom,
  Exam,
  PerformanceMetrics,
  RoomAssignment,
  ScheduleConfig,
  SlotSchedule,
} from '../types/exam';

const PERIOD_LABELS = ['Morning (09:00–12:00)', 'Afternoon (14:00–17:00)', 'Evening (17:30–20:30)', 'Late (20:30–22:30)'];

function formatDateOffset(startDate: string, daysOffset: number): string {
  const parsed = new Date(startDate);
  if (Number.isNaN(parsed.getTime())) {
    return `Day ${daysOffset + 1}`;
  }
  const d = new Date(parsed);
  d.setDate(d.getDate() + daysOffset);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });
}

/**
 * Allocates exams within each assigned color (time slot) to available classrooms
 * using Best-Fit Decreasing (largest exams matched to smallest sufficient rooms)
 * to maximize seat utilization and minimize active rooms/energy consumption.
 */
export function allocateClassroomsAndComputeMetrics(
  exams: Exam[],
  classrooms: Classroom[],
  colorAssignment: Record<string, number>,
  config: ScheduleConfig,
  executionTimeMs: number
): { slots: SlotSchedule[]; metrics: PerformanceMetrics } {
  const slotMap = new Map<number, Exam[]>();
  for (const exam of exams) {
    const slot = colorAssignment[exam.id] ?? 0;
    const list = slotMap.get(slot);
    if (list) list.push(exam);
    else slotMap.set(slot, [exam]);
  }

  const sortedSlotIndices = Array.from(slotMap.keys()).sort((a, b) => a - b);
  const orderedRooms = [...classrooms].sort((a, b) => {
    if (config.roomAllocationStrategy === 'greenest-first') {
      const kwDiff = a.energyKwPerHour - b.energyKwPerHour;
      return kwDiff !== 0 ? kwDiff : a.capacity - b.capacity;
    }
    if (config.roomAllocationStrategy === 'largest-first') {
      return b.capacity - a.capacity;
    }
    // default: best-fit (ascending capacity)
    return a.capacity - b.capacity;
  });

  const slots: SlotSchedule[] = [];
  let sumRoomUtilization = 0;
  let assignmentCount = 0;
  let peakRoomsUsed = 0;
  let totalRoomHoursUsed = 0;
  let wastedSeats = 0;
  let unallocatedStudents = 0;
  let totalEnergyKwh = 0;

  for (const slotIndex of sortedSlotIndices) {
    const slotExams = [...(slotMap.get(slotIndex) || [])].sort(
      (a, b) => b.enrolledCount - a.enrolledCount
    );
    const remainingRooms = [...orderedRooms];
    const assignments: RoomAssignment[] = [];

    let slotStudents = 0;
    let slotCapacity = 0;
    let slotRoomEnergyKw = 0;

    for (const exam of slotExams) {
      slotStudents += exam.enrolledCount;
      // Pick first room in strategy order that satisfies capacity & lab constraint
      let chosenIdx = remainingRooms.findIndex(
        (r) => r.capacity >= exam.enrolledCount && (!exam.requiresLab || r.isLab)
      );
      if (chosenIdx === -1 && !config.strictLabMatching) {
        chosenIdx = remainingRooms.findIndex((r) => r.capacity >= exam.enrolledCount);
      }
      // Fallback: largest remaining room if none fits capacity
      if (chosenIdx === -1 && remainingRooms.length > 0) {
        chosenIdx = remainingRooms.reduce(
          (best, r, idx, arr) => (r.capacity > arr[best].capacity ? idx : best),
          0
        );
      }

      if (chosenIdx !== -1) {
        const room = remainingRooms.splice(chosenIdx, 1)[0];
        const seated = Math.min(exam.enrolledCount, room.capacity);
        const overflow = Math.max(0, exam.enrolledCount - room.capacity);
        const utilizationPct =
          room.capacity > 0 ? Math.min(100, (seated / room.capacity) * 100) : 0;

        slotCapacity += room.capacity;
        wastedSeats += Math.max(0, room.capacity - exam.enrolledCount);
        unallocatedStudents += overflow;
        slotRoomEnergyKw += room.energyKwPerHour;
        sumRoomUtilization += utilizationPct;
        assignmentCount += 1;

        assignments.push({
          examId: exam.id,
          examCode: exam.code,
          examName: exam.name,
          department: exam.department,
          enrolledCount: exam.enrolledCount,
          roomId: room.id,
          roomCode: room.roomCode,
          building: room.building,
          roomCapacity: room.capacity,
          utilizationPct: Number(utilizationPct.toFixed(1)),
          overflowStudents: overflow,
          energyKwPerHour: room.energyKwPerHour,
        });
      } else {
        // No room left in this slot
        unallocatedStudents += exam.enrolledCount;
        assignments.push({
          examId: exam.id,
          examCode: exam.code,
          examName: exam.name,
          department: exam.department,
          enrolledCount: exam.enrolledCount,
          roomId: 'UNASSIGNED',
          roomCode: 'Overflow / Hall Needed',
          building: 'N/A',
          roomCapacity: 0,
          utilizationPct: 0,
          overflowStudents: exam.enrolledCount,
          energyKwPerHour: 0,
        });
      }
    }

    const roomsUsed = assignments.filter((a) => a.roomId !== 'UNASSIGNED').length;
    if (roomsUsed > peakRoomsUsed) peakRoomsUsed = roomsUsed;
    totalRoomHoursUsed += roomsUsed * config.slotDurationHours;

    const slotEnergyKwh =
      (slotRoomEnergyKw + config.campusOverheadKwPerSlot) * config.slotDurationHours;
    totalEnergyKwh += slotEnergyKwh;

    const dayNumber = Math.floor(slotIndex / Math.max(1, config.slotsPerDay)) + 1;
    const periodIdx = slotIndex % Math.max(1, config.slotsPerDay);
    const periodLabel = PERIOD_LABELS[periodIdx] ?? `Period ${periodIdx + 1}`;

    slots.push({
      slotIndex,
      dayNumber,
      dateLabel: formatDateOffset(config.startDate, dayNumber - 1),
      periodLabel,
      assignments,
      totalStudents: slotStudents,
      totalRoomCapacity: slotCapacity,
      roomsUsed,
      slotUtilizationPct:
        slotCapacity > 0 ? Number(((Math.min(slotStudents, slotCapacity) / slotCapacity) * 100).toFixed(1)) : 0,
      energyKwh: Number(slotEnergyKwh.toFixed(1)),
    });
  }

  const totalSlots = slots.length;
  const avgRoomUtilizationPct =
    assignmentCount > 0 ? Number((sumRoomUtilization / assignmentCount).toFixed(1)) : 0;

  // Transparent Baseline: Unoptimized sequential/manual scheduling (1 exam per slot,
  // or minimum 2x slots if rooms weren't packed via graph coloring)
  const baselineSlots = Math.max(totalSlots, exams.length);
  const campusOperatingHours = Number((totalSlots * config.slotDurationHours).toFixed(1));
  const baselineOperatingHours = Number((baselineSlots * config.slotDurationHours).toFixed(1));
  const operatingHoursSaved = Number(
    Math.max(0, baselineOperatingHours - campusOperatingHours).toFixed(1)
  );

  // Average room kW for baseline sequential calculation
  const avgRoomKw =
    classrooms.length > 0
      ? classrooms.reduce((acc, r) => acc + r.energyKwPerHour, 0) / classrooms.length
      : 4.5;
  const baselineEnergyKwh = Number(
    (baselineSlots * (avgRoomKw + config.campusOverheadKwPerSlot) * config.slotDurationHours).toFixed(1)
  );
  const roundedTotalEnergy = Number(totalEnergyKwh.toFixed(1));
  const energySavedKwh = Number(Math.max(0, baselineEnergyKwh - roundedTotalEnergy).toFixed(1));
  const co2SavedKg = Number((energySavedKwh * config.co2KgPerKwh).toFixed(1));

  return {
    slots,
    metrics: {
      totalSlots,
      executionTimeMs,
      avgRoomUtilizationPct,
      peakRoomsUsed,
      totalRoomHoursUsed,
      wastedSeats,
      unallocatedStudents,
      campusOperatingHours,
      baselineOperatingHours,
      operatingHoursSaved,
      totalEnergyKwh: roundedTotalEnergy,
      baselineEnergyKwh,
      energySavedKwh,
      co2SavedKg,
    },
  };
}
