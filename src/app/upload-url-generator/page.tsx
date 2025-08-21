"use client";

import { useState, useEffect } from "react";

interface GenerateUrlResponse {
  uploadUrl: string;
  objectKey: string;
  s3ConsoleUrl: string;
}

export default function UploadUrlGenerator() {
  const [deviceId, setDeviceId] = useState("");
  const [savedDeviceIds, setSavedDeviceIds] = useState<string[]>([]);
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false);
  const [result, setResult] = useState<GenerateUrlResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load saved device IDs from localStorage on component mount
  useEffect(() => {
    const saved = localStorage.getItem("deviceIds");
    if (saved) {
      setSavedDeviceIds(JSON.parse(saved));
    }
  }, []);

  // Save device ID to localStorage
  const saveDeviceId = (newDeviceId: string) => {
    const cleanDeviceId = newDeviceId.trim();
    if (!cleanDeviceId || savedDeviceIds.includes(cleanDeviceId)) return;

    const updatedDeviceIds = [
      cleanDeviceId,
      ...savedDeviceIds.filter((id) => id !== cleanDeviceId),
    ].slice(0, 10); // Keep last 10
    setSavedDeviceIds(updatedDeviceIds);
    localStorage.setItem("deviceIds", JSON.stringify(updatedDeviceIds));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!deviceId.trim()) {
      setError("Please enter a device ID");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/generate-upload-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ deviceId: deviceId.trim() }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate URL");
      }

      const data = await response.json();
      setResult(data);

      // Save the device ID after successful generation
      saveDeviceId(deviceId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const removeDeviceId = (deviceIdToRemove: string) => {
    const updatedDeviceIds = savedDeviceIds.filter(
      (id) => id !== deviceIdToRemove
    );
    setSavedDeviceIds(updatedDeviceIds);
    localStorage.setItem("deviceIds", JSON.stringify(updatedDeviceIds));
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            S3 Upload URL Generator
          </h1>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative">
              <label
                htmlFor="deviceId"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Device ID
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="deviceId"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  required
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500
                  text-gray-700"
                  placeholder="Enter device ID"
                  onFocus={() => setShowDeviceDropdown(true)}
                  onBlur={() =>
                    setTimeout(() => setShowDeviceDropdown(false), 200)
                  }
                />
                {savedDeviceIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowDeviceDropdown(!showDeviceDropdown)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                )}
              </div>

              {showDeviceDropdown && savedDeviceIds.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {savedDeviceIds.map((savedId) => (
                    <div
                      key={savedId}
                      className="flex items-center justify-between px-3 py-2 hover:bg-gray-100 cursor-pointer"
                      onClick={() => {
                        setDeviceId(savedId);
                        setShowDeviceDropdown(false);
                      }}
                    >
                      <span className="text-sm text-gray-900 flex-1 truncate">
                        {savedId}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeDeviceId(savedId);
                        }}
                        className="ml-2 text-red-500 hover:text-red-700"
                        title="Remove device ID"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && <div className="text-red-600 text-sm">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {loading ? "Generating..." : "Generate Upload URL"}
            </button>
          </form>

          {result && (
            <div className="mt-6">
              <div className="border-t pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Generated URLs
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Upload URL (expires in 12 hour)
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={result.uploadUrl}
                        readOnly
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm text-gray-700"
                      />
                      <button
                        type="button"
                        onClick={() => copyToClipboard(result.uploadUrl)}
                        className="px-3 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm"
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Object Key
                    </label>
                    <input
                      type="text"
                      value={result.objectKey}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm text-gray-700"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      AWS S3 Console Link
                    </label>
                    <a
                      href={result.s3ConsoleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      Open in AWS Console
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
