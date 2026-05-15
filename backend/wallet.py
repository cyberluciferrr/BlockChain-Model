import hashlib
import json
import binascii
from ecdsa import SigningKey, VerifyingKey, SECP256k1
from ecdsa.util import sigencode_der, sigdecode_der
import base58


class Wallet:
    def __init__(self, network: str = "ethereum"):
        self.network = network
        self._signing_key = SigningKey.generate(curve=SECP256k1)
        self._verifying_key = self._signing_key.get_verifying_key()
        self.private_key_hex = self._signing_key.to_string().hex()
        self.public_key_hex = self._verifying_key.to_string().hex()
        self.address = self._generate_address()

    @classmethod
    def from_private_key(cls, private_key_hex: str, network: str = "ethereum") -> "Wallet":
        wallet = cls.__new__(cls)
        wallet.network = network
        key_bytes = bytes.fromhex(private_key_hex)
        wallet._signing_key = SigningKey.from_string(key_bytes, curve=SECP256k1)
        wallet._verifying_key = wallet._signing_key.get_verifying_key()
        wallet.private_key_hex = private_key_hex
        wallet.public_key_hex = wallet._verifying_key.to_string().hex()
        wallet.address = wallet._generate_address()
        return wallet

    def _generate_address(self) -> str:
        pub_bytes = bytes.fromhex(self.public_key_hex)
        if self.network == "bitcoin":
            sha256_hash = hashlib.sha256(pub_bytes).digest()
            ripemd160 = hashlib.new("ripemd160")
            ripemd160.update(sha256_hash)
            hashed = ripemd160.digest()
            versioned = b"\x00" + hashed
            checksum = hashlib.sha256(hashlib.sha256(versioned).digest()).digest()[:4]
            address_bytes = versioned + checksum
            return "1" + base58.b58encode(address_bytes).decode()
        elif self.network == "solana":
            return base58.b58encode(hashlib.sha256(pub_bytes).digest()).decode()
        else:
            keccak = hashlib.sha3_256(pub_bytes).hexdigest()
            return "0x" + keccak[-40:]

    def sign(self, message: str) -> str:
        message_hash = hashlib.sha256(message.encode()).digest()
        signature = self._signing_key.sign(message_hash)
        return signature.hex()

    @staticmethod
    def verify_signature(public_key_hex: str, message: str, signature_hex: str) -> bool:
        try:
            pub_bytes = bytes.fromhex(public_key_hex)
            sig_bytes = bytes.fromhex(signature_hex)
            verifying_key = VerifyingKey.from_string(pub_bytes, curve=SECP256k1)
            message_hash = hashlib.sha256(message.encode()).digest()
            return verifying_key.verify(sig_bytes, message_hash)
        except Exception:
            return False

    def to_dict(self) -> dict:
        return {
            "address": self.address,
            "public_key": self.public_key_hex,
            "network": self.network,
        }