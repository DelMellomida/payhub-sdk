"""Maya provider — checkout + QRPh + IP allowlist webhooks."""

MAYA_SANDBOX_IPS = frozenset({"13.229.160.234", "3.1.199.75"})
MAYA_LIVE_IPS = frozenset({"18.138.50.235", "3.1.207.200"})


def verify_maya_ip(client_ip: str | None, env: str = "sandbox") -> None:
    from payhub.errors import PayHubWebhookError

    allowed = MAYA_LIVE_IPS if env == "live" else MAYA_SANDBOX_IPS
    if not client_ip or client_ip not in allowed:
        raise PayHubWebhookError(
            f"Maya webhook IP {client_ip!r} not in allowlist",
            provider="maya",
        )
