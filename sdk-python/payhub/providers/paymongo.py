from typing import Any

import httpx

from payhub.errors import PayHubNetworkError, PayHubPaymentError
from payhub.id_codec import encode_payment_id
from payhub.models import PaymentResult

BASE_URL = "https://api.paymongo.com/v1"


class PayMongoProvider:
    def __init__(self, secret_key: str, env: str = "sandbox") -> None:
        self._secret_key = secret_key
        self._env = env

    def _auth(self) -> tuple[str, str]:
        return self._secret_key, ""

    async def create_payment(
        self,
        *,
        amount: int,
        currency: str = "PHP",
        description: str | None = None,
        metadata: dict[str, Any] | None = None,
        payment_methods: list[str] | None = None,
    ) -> PaymentResult:
        payload = {
            "data": {
                "attributes": {
                    "amount": amount,
                    "currency": currency,
                    "description": description,
                    "metadata": metadata or {},
                    "payment_method_types": payment_methods or ["gcash", "paymaya", "card"],
                }
            }
        }
        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{BASE_URL}/links",
                json=payload,
                auth=self._auth(),
                headers={"Content-Type": "application/json"},
            )
        if res.status_code >= 400:
            raise PayHubNetworkError(res.text, provider="paymongo", http_status=res.status_code)
        data = res.json()["data"]
        return self._map_link(data, amount, currency)

    async def get_payment(self, provider_ref: str) -> PaymentResult:
        async with httpx.AsyncClient() as client:
            res = await client.get(
                f"{BASE_URL}/links/{provider_ref}",
                auth=self._auth(),
            )
        if res.status_code >= 400:
            raise PayHubPaymentError(res.text, provider="paymongo", http_status=res.status_code)
        return self._map_link(res.json()["data"])

    def _map_link(self, data: dict[str, Any], amount: int | None = None, currency: str = "PHP") -> PaymentResult:
        attrs = data["attributes"]
        provider_ref = data["id"]
        status_map = {"paid": "paid", "succeeded": "paid", "failed": "failed", "expired": "expired"}
        status = status_map.get(str(attrs.get("status", "")).lower(), "pending")
        return PaymentResult(
            id=encode_payment_id("paymongo", provider_ref),
            provider_ref=provider_ref,
            provider="paymongo",
            status=status,  # type: ignore[arg-type]
            amount=attrs.get("amount", amount or 0),
            currency=attrs.get("currency", currency),
            checkout_url=attrs.get("checkout_url"),
            created_at=__import__("datetime").datetime.utcnow().isoformat() + "Z",
        )
