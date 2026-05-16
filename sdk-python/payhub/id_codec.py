import base64

PROVIDERS = frozenset({"gcash", "maya", "paymongo"})
VERSION = "phb1"


def encode_payment_id(provider: str, provider_ref: str) -> str:
    encoded = base64.urlsafe_b64encode(provider_ref.encode()).decode().rstrip("=")
    return f"{VERSION}_{provider}_{encoded}"


def decode_payment_id(payment_id: str) -> tuple[str, str]:
    if not payment_id.startswith(f"{VERSION}_"):
        raise ValueError(f"Invalid PayHub payment ID: {payment_id}")
    rest = payment_id[len(VERSION) + 1 :]
    provider, _, encoded = rest.partition("_")
    if provider not in PROVIDERS:
        raise ValueError(f"Unknown provider in payment ID: {provider}")
    pad = "=" * (-len(encoded) % 4)
    provider_ref = base64.urlsafe_b64decode(encoded + pad).decode()
    return provider, provider_ref
