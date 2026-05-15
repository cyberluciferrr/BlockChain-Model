import hashlib
import json
import time
from typing import List, Optional


class Transaction:
    def __init__(self, sender: str, recipient: str, amount: float,
                 signature: str = "", public_key: str = "", data: dict = None):
        self.sender = sender
        self.recipient = recipient
        self.amount = amount
        self.signature = signature
        self.public_key = public_key
        self.timestamp = time.time()
        self.data = data or {}
        self.tx_hash = self.calculate_hash()

    def calculate_hash(self) -> str:
        tx_string = json.dumps({
            "sender": self.sender,
            "recipient": self.recipient,
            "amount": self.amount,
            "timestamp": self.timestamp,
            "data": self.data,
        }, sort_keys=True)
        return hashlib.sha256(tx_string.encode()).hexdigest()

    def to_dict(self) -> dict:
        return {
            "sender": self.sender,
            "recipient": self.recipient,
            "amount": self.amount,
            "signature": self.signature,
            "public_key": self.public_key,
            "timestamp": self.timestamp,
            "data": self.data,
            "tx_hash": self.tx_hash,
        }


class Block:
    def __init__(self, index: int, transactions: List[Transaction],
                 previous_hash: str, difficulty: int = 2, nonce: int = 0,
                 network: str = "bitcoin", extra_data: str = ""):
        self.index = index
        self.timestamp = time.time()
        self.transactions = transactions
        self.previous_hash = previous_hash
        self.difficulty = difficulty
        self.nonce = nonce
        self.network = network
        self.extra_data = extra_data
        self.data = json.dumps([tx.to_dict() for tx in transactions])
        self.hash = self.calculate_hash()

    def calculate_hash(self) -> str:
        block_string = json.dumps({
            "index": self.index,
            "timestamp": self.timestamp,
            "data": self.data,
            "extra_data": self.extra_data,
            "previous_hash": self.previous_hash,
            "nonce": self.nonce,
            "network": self.network,
        }, sort_keys=True)
        return hashlib.sha256(block_string.encode()).hexdigest()

    def mine(self, difficulty: int) -> int:
        target = "0" * difficulty
        iterations = 0
        while not self.hash.startswith(target):
            self.nonce += 1
            self.hash = self.calculate_hash()
            iterations += 1
            if iterations > 1_000_000:
                break
        return iterations

    def to_dict(self) -> dict:
        return {
            "index": self.index,
            "timestamp": self.timestamp,
            "transactions": [tx.to_dict() for tx in self.transactions],
            "previous_hash": self.previous_hash,
            "hash": self.hash,
            "nonce": self.nonce,
            "difficulty": self.difficulty,
            "network": self.network,
            "data": self.data,
            "extra_data": self.extra_data,
        }


class Blockchain:
    NETWORK_CONFIGS = {
        "bitcoin": {"difficulty": 3, "reward": 6.25, "symbol": "BTC", "block_time": 600},
        "ethereum": {"difficulty": 2, "reward": 2.0, "symbol": "ETH", "block_time": 12},
        "solana": {"difficulty": 1, "reward": 0.0, "symbol": "SOL", "block_time": 0.4},
    }

    def __init__(self, network: str = "bitcoin"):
        self.network = network
        config = self.NETWORK_CONFIGS.get(network, self.NETWORK_CONFIGS["bitcoin"])
        self.difficulty = config["difficulty"]
        self.mining_reward = config["reward"]
        self.symbol = config["symbol"]
        self.pending_transactions: List[Transaction] = []
        self.chain: List[Block] = [self.create_genesis_block()]

    def create_genesis_block(self) -> Block:
        genesis_tx = Transaction(
            sender="Genesis",
            recipient="network",
            amount=0,
            data={"message": f"Genesis Block - {self.network.upper()} Network"},
        )
        genesis = Block(
            index=0,
            transactions=[genesis_tx],
            previous_hash="0" * 64,
            difficulty=self.difficulty,
            network=self.network,
            extra_data="The Times 03/Jan/2009 Chancellor on brink of second bailout for banks" if self.network == "bitcoin" else "Genesis"
        )
        genesis.hash = genesis.calculate_hash()
        return genesis

    def get_latest_block(self) -> Block:
        return self.chain[-1]

    def add_transaction(self, sender: str, recipient: str, amount: float,
                        signature: str = "", public_key: str = "", data: dict = None) -> int:
        tx = Transaction(sender, recipient, amount, signature, public_key, data or {})
        self.pending_transactions.append(tx)
        return len(self.pending_transactions) - 1

    def mine_pending_transactions(self, miner_address: str, extra_data: str = "") -> Block:
        if self.mining_reward > 0:
            reward_tx = Transaction(
                sender="NETWORK_REWARD",
                recipient=miner_address,
                amount=self.mining_reward,
                data={"type": "mining_reward"},
            )
            self.pending_transactions.append(reward_tx)

        block = Block(
            index=len(self.chain),
            transactions=self.pending_transactions.copy(),
            previous_hash=self.get_latest_block().hash,
            difficulty=self.difficulty,
            network=self.network,
            extra_data=extra_data
        )
        block.mine(self.difficulty)
        self.chain.append(block)
        self.pending_transactions = []
        return block

    def is_chain_valid(self) -> bool:
        for i in range(1, len(self.chain)):
            current = self.chain[i]
            previous = self.chain[i - 1]
            if current.hash != current.calculate_hash():
                return False
            if current.previous_hash != previous.hash:
                return False
            if not current.hash.startswith("0" * current.difficulty):
                return False
        return True

    def get_balance(self, address: str) -> float:
        balance = 0.0
        for block in self.chain:
            for tx in block.transactions:
                if tx.recipient == address:
                    balance += tx.amount
                if tx.sender == address:
                    balance -= tx.amount
        return balance

    def to_dict(self) -> list:
        return [block.to_dict() for block in self.chain]