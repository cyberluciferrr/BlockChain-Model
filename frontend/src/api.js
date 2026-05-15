import axios from "axios";

const BASE = "http://localhost:5000/api";

export const api = {
  getNetworks: () => axios.get(`${BASE}/networks`),
  getBlockchain: (network) => axios.get(`${BASE}/blockchain/${network}`),
  mineBlock: (network, minerAddress, blockData = "") =>
    axios.post(`${BASE}/blockchain/${network}/mine`, { miner_address: minerAddress, block_data: blockData }),
  addTransaction: (network, tx) =>
    axios.post(`${BASE}/blockchain/${network}/transaction`, tx),
  tamperBlock: (network, index, newData) =>
    axios.post(`${BASE}/blockchain/${network}/tamper/${index}`, { new_data: newData }),
  resetBlockchain: (network) => axios.post(`${BASE}/blockchain/${network}/reset`),
  createWallet: (network) => axios.post(`${BASE}/wallet/create`, { network }),
  signMessage: (privateKey, message) =>
    axios.post(`${BASE}/wallet/sign`, { private_key: privateKey, message }),
  verifySignature: (publicKey, message, signature) =>
    axios.post(`${BASE}/wallet/verify`, { public_key: publicKey, message, signature }),
  computeHash: (text, network) => axios.post(`${BASE}/hash`, { text, network }),
  getNetworkStats: () => axios.get(`${BASE}/network-stats`),
  deployContract: (data) => axios.post(`${BASE}/smart-contract/deploy`, data),
};