-- REVIEW TEMPLATE ONLY. Do not execute on live database without explicit approval.
-- Create a separate login through the approved Neon role manager (no passwords in SQL).
-- Confirm hpl_runtime is not an owner and has no elevated role membership.
-- Execute only against an approved isolated test database as its owner.
BEGIN;
GRANT CONNECT ON DATABASE "hpl-restore-drill" TO hpl_runtime;
GRANT USAGE ON SCHEMA public TO hpl_runtime;
GRANT SELECT ON TABLE public.schema_migrations TO hpl_runtime;
GRANT SELECT,INSERT,UPDATE ON TABLE public.users,public.records,public.imports TO hpl_runtime;
GRANT SELECT,INSERT ON TABLE public.audit TO hpl_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.sessions,public.mobile_push_devices,public.notification_reads,public.record_attachments,public.onboarding_checks TO hpl_runtime;
GRANT SELECT,UPDATE ON TABLE public.organization_setup TO hpl_runtime;
GRANT SELECT,INSERT,UPDATE ON TABLE public.pilot_feedback TO hpl_runtime;
GRANT USAGE ON SEQUENCE public.users_id_seq,public.records_id_seq,public.imports_id_seq,public.audit_id_seq TO hpl_runtime;
-- Verify effective grants, PUBLIC grants, inheritance, schema ownership,
-- runtime API acceptance, migration owner separation and rollback plan.
ROLLBACK; -- deliberately nonpersistent review template; replace only after approval.
