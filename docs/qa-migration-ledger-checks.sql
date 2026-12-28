-- Coverly QA history preparation, 28 December 2026.
-- Read-only. Use the target checks in qa-migration-ledger-reconciliation.md.
-- Reports only digests and counts. Run as one batch, without query logging.
begin isolation level repeatable read read only;
set local search_path = public, extensions;
set local statement_timeout = '30s';

-- Immutable ledger prefix, October aliases and CLI-generated additions.
select count(*) n,
 encode(sha256(convert_to(jsonb_agg(to_jsonb(m) order by version)::text,'UTF8')),'hex') full_hash,
 encode(sha256(convert_to((jsonb_agg(to_jsonb(m) order by version)
   filter(where version<='20260726000000'))::text,'UTF8')),'hex') base_hash,
 encode(sha256(convert_to((jsonb_agg(to_jsonb(m) order by version)
   filter(where version like '202610%'))::text,'UTF8')),'hex') october_hash,
 encode(sha256(convert_to((jsonb_agg(to_jsonb(m) order by version)
   filter(where version>'20260726000000' and version not like '202610%'))::text,'UTF8')),'hex') added_hash
from supabase_migrations.schema_migrations m;

-- Expired work, balances, signup notification objects and ledger dependencies.
select
 (select count(*) from public.feature_usage_reservations where ledger_version=1 and status in ('reserved','processing')) stale_v1,
 (select count(*) from public.feature_usage_monthly m where m.reserved_units is distinct from coalesce((select sum(r.units) from public.feature_usage_reservations r where r.user_id=m.user_id and r.month_key=m.month_key and r.feature=m.feature and not r.is_bypassed and r.status in ('reserved','processing')),0)) balance_deltas,
 (select count(*) from public.app_settings where id=1 and entitlement_mode='enforced') guarded,
 (select count(*) from pg_trigger t join pg_proc p on p.oid=t.tgfoid where not t.tgisinternal and (t.tgname ilike '%admin%notif%' or p.proname ilike '%admin%notif%')) notification_triggers,
 (select count(*) from pg_indexes where indexname in ('admin_notification_devices_admin_user_id_idx','admin_notifications_status_created_at_idx')) notification_indexes,
 (select count(*) from pg_class where relname in ('admin_notification_devices','admin_notifications')) notification_tables,
 (select count(*) from pg_proc where proname='enqueue_new_user_admin_notification') notification_functions,
 (select count(*) from pg_trigger where tgrelid='supabase_migrations.schema_migrations'::regclass and not tgisinternal) ledger_triggers,
 (select count(*) from pg_constraint where confrelid='supabase_migrations.schema_migrations'::regclass) ledger_dependents,
 (select count(*) from pg_rules where schemaname='supabase_migrations' and tablename='schema_migrations') ledger_rules;

-- Final-state comparison with the PostgreSQL 17.12 fixture.
-- Each name selects all overloads. Sort ACL entries, column names and record keys.
-- Keep internal whitespace and literals in routine bodies, normalising only CRLF.
with r as (select c.*, n.nspname||'.'||c.relname as label
  from pg_class c
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('private','public') and c.relname in (
    'user_profiles','feedback_reports','claim_packs',
    'admin_events','inventory_files','app_analytics_events','admin_notification_devices',
    'admin_notifications','user_ownership','revenuecat_webhook_events','revenuecat_sync_leases',
    'revenuecat_verifications','app_settings','feature_usage_monthly','feature_usage_reservations',
    'feature_provider_attempts','claim_pack_tokens','claim_pack_tokens_id_seq','provider_route_jobs',
    'provider_route_runs','provider_route_attempts')),
f as (select p.*,n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')' as label
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('private','public') and p.proname in (
    'admin_get_overview_v2','admin_search_users','admin_list_support_tickets',
    'admin_list_claim_packs_page','admin_list_events_page','admin_list_user_files_page','admin_get_user_property_preview',
    'admin_list_users_page','touch_my_last_active','admin_get_usage_analytics','admin_list_users_analytics_page',
    'admin_get_user_activity','admin_get_user_recent_activity','admin_get_analytics_metric_accounts','enqueue_new_user_admin_notification',
    'resolve_coverly_access','get_my_access_capabilities','get_my_effective_plan','coverly_effective_plan_from_profile',
    'admin_effective_plan_from_profile','admin_tester_status_from_profile','coverly_property_access_class_for_user','coverly_property_allowance_for_user',
    'revenuecat_claim_event','revenuecat_finish_event','revenuecat_begin_sync','revenuecat_release_sync',
    'revenuecat_apply_sync','reserve_my_feature_usage','usage_policy','expire_usage_work',
    'reserve_feature_usage','start_feature_provider_attempt','finish_feature_provider_attempt','settle_feature_usage',
    'load_my_usage_allowances','begin_provider_route','provider_route_step','commit_my_feature_usage',
    'refund_my_feature_usage','expire_feature_usage_reservations')),
detail as (
select 'fn:'||label k,jsonb_build_array(replace(pg_get_functiondef(oid),chr(13),''),prokind,pg_get_userbyid(proowner),proconfig,prosecdef,provolatile,proparallel,proleakproof,proisstrict,obj_description(oid,'pg_proc')) v
  from f
union all
select 'facl:'||label k,to_jsonb(array(select acl::text
  from unnest(coalesce(proacl,acldefault('f',proowner))) acl order by acl::text collate "C")) v
  from f
union all
select 'table:'||label k,jsonb_build_array(relkind,relrowsecurity,relforcerowsecurity,pg_get_userbyid(relowner),relpersistence,relreplident,obj_description(oid,'pg_class')) v
  from r
union all
select 'acl:'||label k,to_jsonb(array(select acl::text
  from unnest(coalesce(relacl,acldefault(case when relkind='S' then 's'::"char" else 'r'::"char" end,relowner))) acl order by acl::text collate "C")) v
  from r
union all
select 'columns:'||label k,jsonb_agg(jsonb_build_array(attname,format_type(atttypid,atttypmod),attnotnull,attidentity,attgenerated,pg_get_expr(d.adbin,d.adrelid),a.attacl,col_description(r.oid,a.attnum)) order by attname collate "C") v
  from r
  join pg_attribute a on r.oid=a.attrelid left
  join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
  where attnum>0 and not attisdropped
  group by label
union all
select 'con:'||label||'.'||conname k,jsonb_build_array(contype,pg_get_constraintdef(t.oid),convalidated,condeferrable,condeferred) v
  from r
  join pg_constraint t on t.conrelid=r.oid
union all
select 'idx:'||label||'.'||i.indexrelid::regclass::text k,jsonb_build_array(pg_get_indexdef(i.indexrelid),indisvalid,indisready,indislive) v
  from r
  join pg_index i on i.indrelid=r.oid
union all
select 'policy:'||label||'.'||polname k,jsonb_build_array(polcmd,polpermissive,array(select case when x=0 then 'public' else pg_get_userbyid(x) end
  from unnest(polroles) x order by 1),pg_get_expr(polqual,polrelid),pg_get_expr(polwithcheck,polrelid)) v
  from r
  join pg_policy p on p.polrelid=r.oid
union all
select 'trg:'||label||'.'||tgname k,jsonb_build_array(tgenabled,pg_get_triggerdef(t.oid)) v
  from r
  join pg_trigger t on t.tgrelid=r.oid
  where not tgisinternal
union all
select 'schema:private' k,jsonb_build_array(pg_get_userbyid(nspowner),nspacl) v
  from pg_namespace
  where nspname='private'
union all
select 'ext:trgm',jsonb_build_array(n.nspname,e.extversion)
  from pg_extension e
  join pg_namespace n on e.extnamespace=n.oid
  where e.extname='pg_trgm'
union all
select 'seed:settings',jsonb_build_array(usage_feature_policies,provider_route_limits)
  from public.app_settings
  where id=1
union all
select 'auth:trigger',jsonb_build_array(tgenabled,pg_get_triggerdef(oid))
  from pg_trigger
  where tgrelid='auth.users'::regclass and tgname='on_auth_user_created_enqueue_admin_notification'
union all
select 'seq:'||n.nspname||'.'||c.relname k,jsonb_build_array(pg_get_userbyid(c.relowner),c.relacl,s.seqtypid::regtype::text,s.seqstart,s.seqincrement,s.seqmax,s.seqmin,s.seqcache,s.seqcycle,pg_get_serial_sequence('private.revenuecat_verifications','id')) v
  from pg_sequence s
  join pg_class c on s.seqrelid=c.oid
  join pg_namespace n on n.oid=c.relnamespace
  where (n.nspname='private' and c.relname='revenuecat_verifications_id_seq') or (n.nspname='public' and c.relname='claim_pack_tokens_id_seq')
)
select count(*) as checks,encode(sha256(convert_to(jsonb_agg(jsonb_build_array(k,v) order by k collate "C")::text,'UTF8')),'hex') as digest
  from detail;

rollback;
