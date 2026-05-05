export const mockNotifications = [
  {
    id: "local-placement-001",
    student_id: 1042,
    notification_type: "Placement",
    title: "Acme Corp Placement Drive",
    message: "Aptitude round starts tomorrow at 10:00 AM in Seminar Hall 2.",
    is_read: false,
    created_at: "2026-05-05T09:30:00.000Z",
    read_at: null,
    metadata: { company: "Acme Corp" }
  },
  {
    id: "local-result-001",
    student_id: 1042,
    notification_type: "Result",
    title: "Semester Result Published",
    message: "Your sixth semester result is now available in the student portal.",
    is_read: false,
    created_at: "2026-05-05T07:45:00.000Z",
    read_at: null,
    metadata: { semester: 6 }
  },
  {
    id: "local-event-001",
    student_id: 1042,
    notification_type: "Event",
    title: "Tech Fest Registration",
    message: "Registration for project expo and coding challenge closes this Friday.",
    is_read: true,
    created_at: "2026-05-04T16:00:00.000Z",
    read_at: "2026-05-04T18:20:00.000Z",
    metadata: { venue: "Main Auditorium" }
  },
  {
    id: "local-placement-002",
    student_id: 1042,
    notification_type: "Placement",
    title: "Interview Slots Released",
    message: "Shortlisted students can select interview slots before 6:00 PM today.",
    is_read: false,
    created_at: "2026-05-04T11:15:00.000Z",
    read_at: null,
    metadata: { drive_id: "drv_interview_slots" }
  },
  {
    id: "local-event-002",
    student_id: 1042,
    notification_type: "Event",
    title: "Guest Lecture",
    message: "Cloud reliability session by an industry architect starts at 2:00 PM.",
    is_read: false,
    created_at: "2026-05-03T08:00:00.000Z",
    read_at: null,
    metadata: { speaker: "Industry Architect" }
  },
  {
    id: "local-result-002",
    student_id: 1042,
    notification_type: "Result",
    title: "Revaluation Window Open",
    message: "Students may apply for revaluation until May 10.",
    is_read: true,
    created_at: "2026-05-02T12:10:00.000Z",
    read_at: "2026-05-03T09:00:00.000Z",
    metadata: { deadline: "2026-05-10" }
  }
];
