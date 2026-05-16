from typing import Any, Literal

from pydantic import BaseModel, Field


class PaymentResult(BaseModel):
    id: str
    provider_ref: str = Field(alias="providerRef")
    provider: Literal["gcash", "maya", "paymongo"]
    status: Literal["pending", "paid", "failed", "expired"]
    amount: int
    currency: str
    checkout_url: str | None = Field(default=None, alias="checkoutUrl")
    expires_at: str | None = Field(default=None, alias="expiresAt")
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: str = Field(alias="createdAt")

    model_config = {"populate_by_name": True}


class PaymentEvent(BaseModel):
    id: str
    type: Literal["payment.paid", "payment.failed", "payment.expired"]
    payment_id: str = Field(alias="paymentId")
    provider_ref: str = Field(alias="providerRef")
    provider: Literal["gcash", "maya", "paymongo"]
    amount: int
    currency: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    received_at: str = Field(alias="receivedAt")
    raw: Any = None

    model_config = {"populate_by_name": True}
