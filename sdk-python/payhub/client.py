from typing import Any, Literal

from payhub.errors import PayHubConfigError
from payhub.id_codec import decode_payment_id
from payhub.models import PaymentEvent, PaymentResult
from payhub.providers.paymongo import PayMongoProvider


class PayHub:
    def __init__(
        self,
        *,
        providers: dict[str, dict[str, Any]] | None = None,
        blockchain: dict[str, dict[str, Any]] | None = None,
        default_provider: Literal["gcash", "maya", "paymongo"] | None = None,
    ) -> None:
        self._providers: dict[str, Any] = {}
        providers = providers or {}
        if pm := providers.get("paymongo"):
            if not pm.get("secret_key"):
                raise PayHubConfigError("paymongo.secret_key is required")
            self._providers["paymongo"] = PayMongoProvider(
                pm["secret_key"],
                env=pm.get("env", "sandbox"),
            )
        if not self._providers:
            raise PayHubConfigError("At least one fiat provider must be configured")
        self._default = default_provider or next(iter(self._providers))
        self.blockchain = blockchain or {}
        self.pay = _PayModule(self)
        self.webhooks = _WebhookModule(self)

    def _provider(self, name: str | None = None) -> Any:
        key = name or self._default
        if key not in self._providers:
            raise PayHubConfigError(f'Provider "{key}" is not configured')
        return self._providers[key]


class _PayModule:
    def __init__(self, hub: PayHub) -> None:
        self._hub = hub

    async def create(
        self,
        *,
        amount: int,
        currency: str = "PHP",
        provider: str | None = None,
        description: str | None = None,
        metadata: dict[str, Any] | None = None,
        payment_methods: list[str] | None = None,
        **_: Any,
    ) -> PaymentResult:
        p = self._hub._provider(provider)
        if isinstance(p, PayMongoProvider):
            return await p.create_payment(
                amount=amount,
                currency=currency,
                description=description,
                metadata=metadata,
                payment_methods=payment_methods,
            )
        raise PayHubConfigError(f"Provider {provider} not implemented in Python MVP")

    async def get(self, payment_id: str) -> PaymentResult:
        prov_name, provider_ref = decode_payment_id(payment_id)
        p = self._hub._provider(prov_name)
        return await p.get_payment(provider_ref)


class _WebhookModule:
    def __init__(self, hub: PayHub) -> None:
        self._hub = hub

    def parse(
        self,
        payload: dict[str, Any],
        *,
        provider: str,
        signature: str | None = None,
        client_ip: str | None = None,
    ) -> PaymentEvent:
        if provider == "maya":
            from payhub.providers.maya import verify_maya_ip

            verify_maya_ip(client_ip)
        # Simplified event mapping for MVP
        ref = payload.get("paymentId") or payload.get("id") or "unknown"
        from payhub.id_codec import encode_payment_id

        return PaymentEvent(
            id=f"evt_{ref}",
            type="payment.paid",
            payment_id=encode_payment_id(provider, str(ref)),  # type: ignore[arg-type]
            provider_ref=str(ref),
            provider=provider,  # type: ignore[arg-type]
            amount=int(payload.get("amount", 0)),
            currency=str(payload.get("currency", "PHP")),
            received_at=__import__("datetime").datetime.utcnow().isoformat() + "Z",
            raw=payload,
        )
