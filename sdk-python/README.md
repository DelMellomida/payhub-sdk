# payhub-sdk (Python)

Python package with API parity to the TypeScript `payhub-sdk`.

```bash
pip install payhub-sdk
```

```python
import asyncio
from payhub import PayHub

async def main():
    sdk = PayHub(
        providers={"paymongo": {"secret_key": "sk_test", "env": "sandbox"}},
        default_provider="paymongo",
    )
    payment = await sdk.pay.create(amount=10000, currency="PHP")
    print(payment.checkout_url)

asyncio.run(main())
```
