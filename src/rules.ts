import type { Rule } from "./types.js";

export const defaultRules: Rule[] = [
  {
    id: "auth_sessions",
    title: "Auth / sessions",
    paths: ["**/*auth*", "**/*session*", "**/*password*", "**/*token*"],
    terms: ["password", "token", "session", "jwt"],
    checklist: [
      "Test valid login still works",
      "Test invalid credentials fail",
      "Confirm passwords, tokens, or session IDs are not logged",
      "Check session expiration behavior"
    ]
  },
  {
    id: "database_migrations",
    title: "Database migrations",
    paths: ["**/migrations/**", "**/*migration*"],
    terms: ["alter table", "create table", "drop table", "add column", "remove column"],
    checklist: [
      "Confirm migration runs successfully",
      "Check rollback behavior",
      "Check whether existing data needs a backfill",
      "Check whether this migration may lock a large table"
    ]
  },
  {
    id: "payments_billing",
    title: "Payments / billing",
    paths: ["**/*payment*", "**/*billing*", "**/*invoice*", "**/*stripe*", "**/*webhook*"],
    terms: ["stripe", "payment", "invoice", "webhook", "idempot"],
    checklist: [
      "Test successful payment flow",
      "Test failed payment flow",
      "Verify webhook signature validation",
      "Check idempotency for duplicate webhook delivery"
    ]
  },
  {
    id: "email_delivery",
    title: "Email delivery",
    paths: ["**/*email*", "**/*mailer*", "**/*notification*"],
    terms: ["send_email", "mailer", "email", "notification"],
    checklist: [
      "Test email is sent in the expected case",
      "Test email failure behavior",
      "Confirm email content does not expose sensitive data"
    ]
  },
  {
    id: "authorization",
    title: "Authorization",
    paths: ["**/*policy*", "**/*permission*", "**/*role*", "**/*admin*"],
    terms: ["authorize", "permission", "role", "admin", "can?"],
    checklist: [
      "Check access for allowed users",
      "Check access for forbidden users",
      "Confirm admin-only behavior is protected",
      "Check whether authorization is enforced server-side"
    ]
  },
  {
    id: "logging_sensitive_data",
    title: "Logging / sensitive data",
    paths: ["**/*log*", "**/*logger*", "**/*audit*"],
    terms: ["console.log", "logger", "log.", "password", "token", "secret", "api_key"],
    checklist: [
      "Confirm sensitive values are not logged",
      "Check logs include enough context for debugging",
      "Check noisy logs will not overwhelm production output"
    ]
  }
];
