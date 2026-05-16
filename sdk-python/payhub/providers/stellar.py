"""Stellar adapter placeholder — use TypeScript @payhub/provider-stellar for full support."""

from payhub.errors import PayHubConfigError


class StellarProvider:
    def __init__(self, *, network: str, secret_key: str) -> None:
        if not secret_key:
            raise PayHubConfigError("stellar.secret_key is required", provider="stellar")
        self.network = network
        self._secret_key = secret_key

    async def send(self, **_kwargs: object) -> None:
        raise PayHubConfigError(
            "Install stellar-sdk and use payhub.providers.stellar when implemented",
            provider="stellar",
        )
