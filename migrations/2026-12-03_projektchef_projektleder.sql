-- Anvendt via MCP: projektchef_rename, projektleder_enum_new, projektleder_areas_core, zone_people_grants
-- Rollen 'projektleder' (sagsniveau) er omdøbt til 'projektchef'. Ny rolle 'projektleder' = admin på sine ansvarsområder (plan_zones = fag/zone) på en sag.
-- zone_people(zone_id,user_id,project_id,company_id,is_lead): projektchef/admin knytter ledere og folk til områder (RPC zone_assign).
-- Hjælpere: is_plead, lead_zone, lead_project, lead_zone_any, lead_sees, manages_chef (gamle manages), manages (chef + leder på sag), manages_z(projekt,zone), manages_e(projekt,bruger).
-- Policies for tasks/photo_entries/time_entries/ks_updates/task_updates/task_items omskrevet til zone-/personscope; storage læser kun egne områders filer.
-- Projektleder er aldrig sagsmedlem (is_project_member false) og kan ikke dele sager, oprette områder eller redigere sagen. Triggeren ab_lead_zone lægger nye opgaver/KS i lederens eneste område.
-- RPC'er: zone_assign, lead_create_employee; pl_approve_week/pl_reopen_week/pl_time_totals gælder også leder (kun folk i egne områder).

-- Sprog (anvendt via MCP: languages_ro_lt_uk): profiles_lang_chk tillader ro/lt/uk; create_draft_employee, pl_create_employee og lead_create_employee accepterer dem.
-- Klient: i18n-ui.js (ordbog, indlæses kun ved ro/lt/uk) + oversættelsesmotor i index.html; invitationsmails på ro/lt/uk i send-mail.mjs.
