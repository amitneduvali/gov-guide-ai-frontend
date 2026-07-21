"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiService } from '@/services/api';

type Features = {
  voice?: boolean;
  translation?: boolean;
  chat?: boolean;
  eligibility?: boolean;
  dashboard?: boolean;
  compare?: boolean;
  search?: boolean;
  announcements?: boolean;
  maintenance?: boolean;
  dark_mode?: boolean;
  analytics?: boolean;
  feedback?: boolean;
  registration?: boolean;
  google_login?: boolean;
};

type FeaturesContextType = {
  features: Features;
  loading: boolean;
};

const FeaturesContext = createContext<FeaturesContextType>({
  features: {},
  loading: true,
});

export const useFeatures = () => useContext(FeaturesContext);

export const FeaturesProvider = ({ children }: { children: React.ReactNode }) => {
  const [features, setFeatures] = useState<Features>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatures = async () => {
      try {
        const data = await apiService.getFeatures();
        setFeatures(data);
      } catch (error) {
        console.error("Failed to load features:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatures();
  }, []);

  if (!loading && features.maintenance) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
          <div className="text-5xl mb-4">🚧</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Under Maintenance</h1>
          <p className="text-gray-600">
            We are currently performing scheduled maintenance. Please check back later.
          </p>
        </div>
      </div>
    );
  }

  return (
    <FeaturesContext.Provider value={{ features, loading }}>
      {children}
    </FeaturesContext.Provider>
  );
};
