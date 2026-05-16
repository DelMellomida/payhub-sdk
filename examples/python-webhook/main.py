"""FastAPI-style webhook handler example (stdlib HTTP server)."""

from payhub import PayHub

sdk = PayHub(
    providers={"paymongo": {"secret_key": "sk_test", "env": "sandbox"}},
    default_provider="paymongo",
)

# In production: verify PayMongo HMAC with raw body + Paymongo-Signature header
sample_payload = {
    "data": {
        "attributes": {
            "type": "payment.paid",
            "data": {
                "id": "link_abc",
                "attributes": {"amount": 10000, "currency": "PHP", "status": "paid"},
            },
        }
    }
}

event = sdk.webhooks.parse(sample_payload, provider="paymongo")
print(event.type, event.payment_id)
