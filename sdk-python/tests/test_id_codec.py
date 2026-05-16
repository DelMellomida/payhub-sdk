from payhub.id_codec import decode_payment_id, encode_payment_id


def test_round_trip():
    pid = encode_payment_id("paymongo", "link_abc")
    assert pid.startswith("phb1_paymongo_")
    provider, ref = decode_payment_id(pid)
    assert provider == "paymongo"
    assert ref == "link_abc"
