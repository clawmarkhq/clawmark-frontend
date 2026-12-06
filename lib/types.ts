/** Response shapes from clawmark-backend. Amounts are base-unit strings. */

export interface Overview {
  network: string;
  testnet: boolean;
  contracts: { redemption_queue: string; control_registry: string };
  assets: { id: string; kind: AssetKind; contract: string; code?: string; issuer?: string; test_asset: boolean }[];
}

export type AssetKind = "StellarAsset" | "OzRwa";

export interface RedemptionTimes {
  contract: string;
  asset: string;
  kind: AssetKind;
  decimals: number;
  enabled: boolean | null;
  policy: {
    ack_window_secs: number;
    settle_window_secs: number;
    fee_bps: number;
    min_amount: string;
    policy_hash: string;
    policy_url: string;
  } | null;
  onchain_stats: Record<string, string> | null;
  times: {
    total: number;
    settled: number;
    open: number;
    breached: number;
    median_settle_secs: number | null;
    p90_settle_secs: number | null;
    max_settle_secs: number | null;
    median_accept_secs: number | null;
    on_time_rate: number | null;
    oldest_open_at: string | null;
    last_settled_at: string | null;
  };
}

export interface SettledRedemption {
  id: string;
  asset_contract: string;
  holder: string;
  amount: string;
  rail: string | null;
  breached: boolean;
  requested_at: string;
  accepted_at: string | null;
  closed_at: string;
  settle_secs: string;
  cash_ref_hash: string | null;
  last_tx: string | null;
}

export interface ControlTestSummary {
  id: number;
  asset_id: string;
  holder: string;
  amount: string;
  status: "running" | "passed" | "failed" | "error";
  started_at: string;
  finished_at: string | null;
  registry_run_id: string | null;
  registry_tx: string | null;
  evidence_hash: string | null;
  evidence_uri: string | null;
  evidence_signer?: string | null;
  evidence_attach_tx: string | null;
  error?: string | null;
  requested_by?: string | null;
  summary: { passed: boolean; failed_steps: string[] } | null;
}

export interface EvidenceStep {
  name: string;
  description: string;
  expected: string;
  passed: boolean;
  simulated: boolean;
  tx_hash?: string;
  ledger?: number;
  closed_at?: string;
  tx_successful?: boolean;
  result_code?: string;
  op_result_codes?: string[];
  error?: string;
  details?: Record<string, unknown>;
}

export interface EvidencePack {
  schema: string;
  network: string;
  network_passphrase: string;
  test_id: number;
  asset: { id: string; kind: AssetKind; contract?: string; code?: string; issuer?: string };
  holder: string;
  amount: string;
  started_at: string;
  finished_at: string;
  preflight: Record<string, unknown>;
  steps: EvidenceStep[];
  registry_run: {
    contract: string;
    run_id: string;
    tx_hash: string;
    ledger: number;
    closed_at: string;
    passed: boolean;
    authorizer: string;
    attester: string;
    balance_before: string;
    balance_after: string;
    steps: { control: string; call_ok: boolean; probe_ok: boolean; error_code: number }[];
  } | null;
  summary: { passed: boolean; failed_steps: string[] };
  notes: string[];
  signature?: { algorithm: string; signer: string; hash: string; value: string };
}

export type UserRole = "admin" | "maker" | "checker" | "operator" | "viewer";

export interface Me {
  user: { id: number; name: string; roles: UserRole[] };
  network: string;
  signers: Record<string, boolean>;
  contracts: { redemption_queue: string; control_registry: string };
  accounts: { queue_admin: string; operator: string; attester: string; holders: string[]; control_test_holder: string };
}

export interface Asset {
  id: string;
  kind: AssetKind;
  contractId: string;
  code?: string;
  issuer?: string;
  decimals: number;
  policyFile: string;
  policyHash: string;
}

export type RedemptionStatus = "Requested" | "Accepted" | "Settled" | "Rejected" | "Cancelled" | "Reclaimed" | "Seized";

export interface Redemption {
  id: string;
  asset_contract: string;
  holder: string;
  amount: string;
  payout_ref: string;
  status: RedemptionStatus;
  requested_at: string;
  ack_deadline: string;
  settle_deadline: string;
  accepted_at: string | null;
  closed_at: string | null;
  breached: boolean;
  cash_ref_hash: string | null;
  rail: string | null;
  reason: string | null;
  request_tx: string | null;
  last_tx: string | null;
  updated_ledger: number | null;
  updated_at: string;
  has_cash_ref?: boolean;
}

export interface ChainEvent {
  id: string;
  source: string;
  contract_id: string;
  name: string;
  ledger: number;
  closed_at: string;
  tx_hash: string;
  topics: unknown[];
  data: Record<string, unknown> | unknown;
}

export interface Alert {
  id: string;
  target: string;
  kind: string;
  severity: "critical" | "warning" | "info";
  summary: string;
  details: { changes?: { path: string; before: unknown; after: unknown }[] } & Record<string, unknown>;
  ledger: number | null;
  created_at: string;
  acknowledged_at: string | null;
  acknowledged_by_name: string | null;
}

export interface Snapshot {
  target: string;
  label: string;
  ledger: number | null;
  taken_at: string;
  snapshot: Record<string, unknown>;
}

export interface Approval {
  id: number;
  asset_id: string;
  action: "mint" | "burn";
  target: string;
  amount: string;
  reason: string;
  status: "pending" | "rejected" | "executing" | "executed" | "failed";
  maker_id: number;
  checker_id: number | null;
  decided_at: string | null;
  decision_note: string | null;
  tx_hash: string | null;
  error: string | null;
  created_at: string;
  maker_name: string;
  checker_name: string | null;
}

export interface Webhook {
  id: number;
  url: string;
  event_types: string[];
  active: boolean;
  created_at: string;
}

export interface Delivery {
  id: string;
  event_id: string;
  event_type: string;
  status: string;
  attempts: number;
  last_status: number | null;
  last_error: string | null;
  created_at: string;
  delivered_at: string | null;
}

export interface AuditEntry {
  id: string;
  user_id: number | null;
  user_name: string | null;
  action: string;
  target: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}
