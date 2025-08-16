import React, { useState, useEffect } from "react";
import { AptosClient } from "aptos";
import { motion } from "framer-motion";

const NODE_URL = "https://fullnode.devnet.aptoslabs.com/v1";
const client = new AptosClient(NODE_URL);

// Replace with your actual deployed module address
const MODULE_ADDRESS = "0xe6b80468a1ee363f8c3470ff25ab726093e4eae42c80e5f6a6821e19c6cffa6e";

interface Message {
  sender: string;
  content: string;
  timestamp: number;
}

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connectWallet = async () => {
    if ((window as any).petra) {
      try {
        const response = await (window as any).petra.connect();
        setAccount(response.address);
        setIsConnected(true);
        setError(null);
        // Fetch messages after connecting
        await fetchMessages();
      } catch (err) {
        console.error("Wallet connection failed:", err);
        setError("Failed to connect wallet");
      }
    } else {
      alert("Petra Wallet not found! Please install it.");
    }
  };

  const disconnectWallet = async () => {
    try {
      if ((window as any).petra) {
        await (window as any).petra.disconnect();
      }
    } catch (err) {
      console.error("Wallet disconnect failed:", err);
    }
    setAccount(null);
    setIsConnected(false);
    setMessages([]);
    setError(null);
  };

  const initializeBillboard = async () => {
    if (!account) return;

    try {
      setIsLoading(true);
      setError(null);

      const payload = {
        type: "entry_function_payload",
        function: `${MODULE_ADDRESS}::billboard::initialize`,
        type_arguments: [],
        arguments: [],
      };

      const txnHash = await (window as any).petra.signAndSubmitTransaction(payload);
      await client.waitForTransactionWithResult(txnHash.hash);
      
      console.log("Billboard initialized successfully");
    } catch (err: any) {
      console.error("Failed to initialize billboard:", err);
      setError(`Failed to initialize billboard: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const postMessage = async () => {
    if (!account || !message.trim()) return;

    try {
      setIsLoading(true);
      setError(null);

      const payload = {
        type: "entry_function_payload",
        function: `${MODULE_ADDRESS}::billboard::post_message`,
        type_arguments: [],
        arguments: [message.trim()],
      };

      const txnHash = await (window as any).petra.signAndSubmitTransaction(payload);
      await client.waitForTransactionWithResult(txnHash.hash);
      
      setMessage("");
      await fetchMessages();
      console.log("Message posted successfully");
    } catch (err: any) {
      console.error("Failed to post message:", err);
      setError(`Failed to post message: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async () => {
    if (!account) return;

    try {
      setError(null);
      
      // Try to get user's messages first
      const userRes: any = await client.view({
        function: `${MODULE_ADDRESS}::billboard::get_user_messages`,
        type_arguments: [],
        arguments: [account],
      });
      
      if (userRes && userRes[0] && Array.isArray(userRes[0])) {
        setMessages(userRes[0]);
      } else {
        // If no user messages, try to get global messages
        const globalRes: any = await client.view({
          function: `${MODULE_ADDRESS}::billboard::get_messages`,
          type_arguments: [],
          arguments: [],
        });
        setMessages(globalRes && globalRes[0] ? globalRes[0] : []);
      }
    } catch (err: any) {
      console.error("Error fetching messages:", err);
      // Don't set error for fetching - just log it
      setMessages([]);
    }
  };

  const checkIfInitialized = async () => {
    if (!account) return false;

    try {
      const res: any = await client.view({
        function: `${MODULE_ADDRESS}::billboard::is_user_initialized`,
        type_arguments: [],
        arguments: [account],
      });
      return res && res[0] === true;
    } catch (err) {
      console.error("Error checking initialization:", err);
      return false;
    }
  };

  useEffect(() => {
    if (isConnected && account) {
      fetchMessages();
    }
  }, [isConnected, account]);

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-indigo-900 to-black overflow-hidden">
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-800/20 via-purple-900/30 to-black animate-pulse"></div>

      {/* Floating particles */}
      {Array.from({ length: 15 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-blue-400 rounded-full opacity-50"
          animate={{
            y: [0, -20, 0],
            x: [0, Math.random() * 50 - 25, 0],
          }}
          transition={{
            duration: 4 + Math.random() * 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
          }}
        />
      ))}

      {/* Wallet button at top-right */}
      <div className="absolute top-4 right-4 z-20">
        {!isConnected ? (
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0px 0px 20px rgba(255,255,255,0.5)" }}
            whileTap={{ scale: 0.95 }}
            onClick={connectWallet}
            disabled={isLoading}
            className="px-5 py-2 text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-pink-500 to-purple-600 shadow-lg transition duration-300 disabled:opacity-50"
          >
            {isLoading ? "Connecting..." : "Connect Wallet"}
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0px 0px 20px rgba(255,100,100,0.5)" }}
            whileTap={{ scale: 0.95 }}
            onClick={disconnectWallet}
            className="px-5 py-2 text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-red-500 to-orange-500 shadow-lg transition duration-300"
          >
            Disconnect
          </motion.button>
        )}
      </div>

      {/* Billboard main UI */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 p-8 rounded-2xl bg-white/10 backdrop-blur-lg shadow-2xl border border-white/20 w-full max-w-2xl"
      >
        <h1 className="text-4xl font-bold text-white text-center mb-4 drop-shadow-lg">
          On-chain Billboard
        </h1>

        {/* Error display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200"
          >
            <p className="text-sm">{error}</p>
          </motion.div>
        )}

        {isConnected && (
          <>
            {/* Initialize button */}
            <div className="mb-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={initializeBillboard}
                disabled={isLoading}
                className="w-full px-6 py-2 mb-3 text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 shadow-lg hover:opacity-90 transition duration-300 disabled:opacity-50"
              >
                {isLoading ? "Initializing..." : "Initialize Billboard"}
              </motion.button>
            </div>

            <div className="mb-4">
              <input
                type="text"
                placeholder="Type your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-2 rounded-lg bg-black/40 text-white border border-white/20 focus:outline-none focus:border-white/40 disabled:opacity-50"
                onKeyPress={(e) => e.key === 'Enter' && !isLoading && postMessage()}
              />
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={postMessage}
                disabled={isLoading || !message.trim()}
                className="w-full px-6 py-3 mt-3 text-lg font-semibold text-white rounded-lg bg-gradient-to-r from-green-500 to-teal-600 shadow-lg hover:opacity-90 transition duration-300 disabled:opacity-50"
              >
                {isLoading ? "Posting..." : "Post Message"}
              </motion.button>
            </div>

            <div className="bg-black/30 rounded-lg p-4 border border-white/10 max-h-64 overflow-y-auto">
              {messages.length === 0 ? (
                <p className="text-gray-400 text-center">
                  {isLoading ? "Loading messages..." : "No messages yet. Be the first to post!"}
                </p>
              ) : (
                messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                    className="p-3 mb-2 rounded-lg bg-white/10 text-white"
                  >
                    <p className="text-sm text-green-400 break-all">
                      {msg.sender.slice(0, 6)}...{msg.sender.slice(-4)}
                    </p>
                    <p className="text-lg">{msg.content}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(msg.timestamp * 1000).toLocaleString()}
                    </p>
                  </motion.div>
                ))
              )}
            </div>
          </>
        )}

        {!isConnected && (
          <div className="text-center text-gray-300">
            <p>Connect your Petra wallet to start posting messages!</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default App;