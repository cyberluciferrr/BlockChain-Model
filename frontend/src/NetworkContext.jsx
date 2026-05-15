import React, { createContext, useContext, useState } from "react";

const NetworkContext = createContext();

export function NetworkProvider({ children }) {
  const [selectedNetwork, setSelectedNetwork] = useState("bitcoin");

  return (
    <NetworkContext.Provider value={{ selectedNetwork, setSelectedNetwork }}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  return useContext(NetworkContext);
}