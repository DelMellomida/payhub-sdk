class PayHubError(Exception):
    def __init__(
        self,
        message: str,
        *,
        provider: str | None = None,
        provider_code: str | None = None,
        http_status: int | None = None,
    ) -> None:
        super().__init__(message)
        self.provider = provider
        self.provider_code = provider_code
        self.http_status = http_status


class PayHubConfigError(PayHubError):
    pass


class PayHubPaymentError(PayHubError):
    pass


class PayHubWebhookError(PayHubError):
    pass


class PayHubUnsupportedOperationError(PayHubError):
    pass


class PayHubNetworkError(PayHubError):
    pass


class PayHubBlockchainError(PayHubError):
    pass
