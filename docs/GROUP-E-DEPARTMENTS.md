# Group E — Department expansion (24–28)
Baseline Group D main 3ea854c. Five departments remain one application.
- 24 Operations: optional task type, site access and safety instructions; today's tasks, overdue work, unassigned queue.
- 25 Logistics: transport mode, dispatch date, delivery instructions; dispatch vs expected date validation; pending dispatch, exceptions, overdue deliveries.
- 26 Recruitment: employment type, application date, interview notes; application vs interview date validation; screening and interview queues.
- 27 Inventory: asset model, condition, maintenance due date; maintenance date validation; availability, maintenance, overdue queues and calendar.
- 28 Support: case category, resolution due date, resolution notes; open/investigation/overdue queues and calendar.
All new fields optional; existing required fields and status transitions unchanged. Existing payload JSON and version checks used; CSV columns extended; omitted columns preserve prior data. Manager/admin queues use workspace scope; employee queue drilldown is assigned-only. Unassigned browsing does not expose new private fields or use hidden deadline fields in mobile metric filters. Dates use Kabul day; new reminders reuse existing notification feed. Review, comments and attachments remain shared.
No schema migration, dependency or native runtime change. No external shipping tracking, applicant scoring, asset financial accounting, customer portal or mandatory new approval policy. Physical UI checks, business acceptance and OTA publication are separate release gates. 
