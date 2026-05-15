from flask import Flask, jsonify, request
from flask_cors import CORS
from blockchain import Blockchain
from wallet import Wallet
from network_config import NETWORKS
import json

app = Flask(__name__)
CORS(app)

blockchains = {
    "bitcoin": Blockchain("bitcoin"),
    "ethereum": Blockchain("ethereum"),
    "solana": Blockchain("solana"),
}

wallets = {}


@app.route("/api/networks", methods=["GET"])
def get_networks():
    return jsonify(NETWORKS)


@app.route("/api/blockchain/<network>", methods=["GET"])
def get_blockchain(network):
    if network not in blockchains:
        return jsonify({"error": "Network not found"}), 404
    chain = blockchains[network]
    return jsonify({
        "chain": chain.to_dict(),
        "length": len(chain.chain),
        "is_valid": chain.is_chain_valid(),
        "network": network,
        "difficulty": chain.difficulty,
        "pending_transactions": [tx.to_dict() for tx in chain.pending_transactions],
    })


@app.route("/api/blockchain/<network>/mine", methods=["POST"])
def mine_block(network):
    if network not in blockchains:
        return jsonify({"error": "Network not found"}), 404
    data = request.get_json() or {}
    miner_address = data.get("miner_address", "anonymous")
    extra_data = data.get("block_data", "")
    chain = blockchains[network]
    block = chain.mine_pending_transactions(miner_address, extra_data=extra_data)
    return jsonify({
        "message": "Block mined successfully",
        "block": block.to_dict(),
        "chain_length": len(chain.chain),
    })


@app.route("/api/blockchain/<network>/transaction", methods=["POST"])
def add_transaction(network):
    if network not in blockchains:
        return jsonify({"error": "Network not found"}), 404
    data = request.get_json()
    required = ["sender", "recipient", "amount"]
    if not all(k in data for k in required):
        return jsonify({"error": "Missing required fields"}), 400
    chain = blockchains[network]
    signature = data.get("signature", "")
    public_key = data.get("public_key", "")
    tx_index = chain.add_transaction(
        sender=data["sender"],
        recipient=data["recipient"],
        amount=float(data["amount"]),
        signature=signature,
        public_key=public_key,
        data=data.get("data", {}),
    )
    return jsonify({
        "message": f"Transaction added to pending pool",
        "transaction_index": tx_index,
        "pending_count": len(chain.pending_transactions),
    })


@app.route("/api/blockchain/<network>/tamper/<int:block_index>", methods=["POST"])
def tamper_block(network, block_index):
    if network not in blockchains:
        return jsonify({"error": "Network not found"}), 404
    data = request.get_json()
    chain = blockchains[network]
    if block_index >= len(chain.chain) or block_index == 0:
        return jsonify({"error": "Cannot tamper with this block"}), 400
    chain.chain[block_index].data = data.get("new_data", "TAMPERED DATA")
    chain.chain[block_index].hash = chain.chain[block_index].calculate_hash()
    return jsonify({
        "message": "Block tampered (chain is now invalid)",
        "is_valid": chain.is_chain_valid(),
        "block": chain.chain[block_index].to_dict(),
    })


@app.route("/api/blockchain/<network>/reset", methods=["POST"])
def reset_blockchain(network):
    if network not in blockchains:
        return jsonify({"error": "Network not found"}), 404
    blockchains[network] = Blockchain(network)
    return jsonify({"message": f"{network} blockchain reset", "success": True})


@app.route("/api/wallet/create", methods=["POST"])
def create_wallet():
    data = request.get_json() or {}
    network = data.get("network", "ethereum")
    wallet = Wallet(network)
    wallet_id = wallet.address
    wallets[wallet_id] = wallet
    return jsonify({
        "address": wallet.address,
        "public_key": wallet.public_key_hex,
        "private_key": wallet.private_key_hex,
        "network": network,
        "warning": "Never share your private key in real applications!",
    })


@app.route("/api/wallet/sign", methods=["POST"])
def sign_message():
    data = request.get_json()
    private_key_hex = data.get("private_key")
    network = data.get("network", "ethereum")
    message = data.get("message", "")
    if not private_key_hex:
        return jsonify({"error": "Private key required"}), 400
    try:
        wallet = Wallet.from_private_key(private_key_hex, network=network)
        signature = wallet.sign(message)
        return jsonify({
            "signature": signature,
            "message": message,
            "public_key": wallet.public_key_hex,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route("/api/wallet/verify", methods=["POST"])
def verify_signature():
    data = request.get_json()
    public_key_hex = data.get("public_key")
    message = data.get("message", "")
    signature = data.get("signature", "")
    try:
        is_valid = Wallet.verify_signature(public_key_hex, message, signature)
        return jsonify({"valid": is_valid, "message": message})
    except Exception as e:
        return jsonify({"error": str(e), "valid": False}), 400


@app.route("/api/hash", methods=["POST"])
def compute_hash():
    data = request.get_json()
    text = data.get("text", "")
    network = data.get("network", "bitcoin")
    from blockchain import Blockchain
    import hashlib
    sha256 = hashlib.sha256(text.encode()).hexdigest()
    if network == "solana":
        import hashlib
        result = hashlib.sha512(text.encode()).hexdigest()[:64]
    else:
        result = sha256
    return jsonify({
        "input": text,
        "sha256": sha256,
        "network_hash": result,
        "length": len(result),
    })


@app.route("/api/smart-contract/deploy", methods=["POST"])
def deploy_contract():
    data = request.get_json()
    name = data.get("name", "MyContract")
    code = data.get("code", "")
    deployer = data.get("deployer", "0x000")
    import hashlib, time
    contract_address = "0x" + hashlib.sha256(f"{deployer}{name}{time.time()}".encode()).hexdigest()[:40]
    chain = blockchains["ethereum"]
    chain.add_transaction(
        sender=deployer,
        recipient=contract_address,
        amount=0,
        data={"type": "contract_deploy", "name": name, "code": code[:500]},
    )
    return jsonify({
        "contract_address": contract_address,
        "name": name,
        "deployer": deployer,
        "status": "deployed",
        "message": "Contract deployed to pending transactions. Mine to confirm.",
    })


@app.route("/api/network-stats", methods=["GET"])
def network_stats():
    stats = {}
    for net, chain in blockchains.items():
        stats[net] = {
            "blocks": len(chain.chain),
            "pending_transactions": len(chain.pending_transactions),
            "difficulty": chain.difficulty,
            "is_valid": chain.is_chain_valid(),
            "total_transactions": sum(
                len(b.transactions) if hasattr(b, "transactions") else 0
                for b in chain.chain
            ),
        }
    return jsonify(stats)


if __name__ == "__main__":
    app.run(debug=True, port=5000)