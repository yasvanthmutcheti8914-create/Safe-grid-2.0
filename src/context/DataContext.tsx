import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Incident, VideoRecord, Camera, SystemHealth } from '../types';
import { api } from '../services/api';

interface SimulatedAlarmState {
  incidentId: string;
  location: string;
  approvedBy: string;
  bannerText: string;
  disclaimer: string;
}

interface DataContextType {
  incidents: Incident[];
  videos: VideoRecord[];
  cameras: Camera[];
  health: SystemHealth | null;
  activeAlarm: SimulatedAlarmState | null;
  dismissAlarm: () => void;
  refreshIncidents: () => Promise<void>;
  refreshVideos: () => Promise<void>;
  loading: boolean;
  wsConnected: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<SimulatedAlarmState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [wsConnected, setWsConnected] = useState<boolean>(false);

  const refreshIncidents = useCallback(async () => {
    try {
      const data = await api.getIncidents();
      setIncidents(data);
    } catch (e) {
      console.error('Failed to fetch incidents', e);
    }
  }, []);

  const refreshVideos = useCallback(async () => {
    try {
      const data = await api.getVideos();
      setVideos(data);
    } catch (e) {
      console.error('Failed to fetch videos', e);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    await Promise.allSettled([
      refreshIncidents(),
      refreshVideos(),
      api.getCameras().then(setCameras).catch(console.error),
      api.getHealth().then(setHealth).catch(console.error),
    ]);
    setLoading(false);
  }, [refreshIncidents, refreshVideos]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // WebSocket Connection for Real-Time Control Room Updates
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    let socket: WebSocket | null = null;
    let retryTimeout: any = null;

    const connectWs = () => {
      try {
        socket = new WebSocket(wsUrl);

        socket.onopen = () => {
          setWsConnected(true);
        };

        socket.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'NEW_INCIDENT') {
              refreshIncidents();
            } else if (msg.type === 'INCIDENT_STATUS_CHANGE') {
              refreshIncidents();
            } else if (msg.type === 'SIMULATED_ALARM') {
              setActiveAlarm({
                incidentId: msg.data.incident_id,
                location: msg.data.location,
                approvedBy: msg.data.approved_by,
                bannerText: msg.data.banner_text,
                disclaimer: msg.disclaimer || 'SIMULATED, no real alarm or emergency service is connected.',
              });
              // Beep sound indicator (synthesized Web Audio API)
              try {
                const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                const osc = ctx.createOscillator();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(440, ctx.currentTime);
                osc.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.3);
              } catch (_) {}
            } else if (msg.type === 'ANALYSIS_PROGRESS') {
              refreshVideos();
            }
          } catch (e) {
            console.error('WebSocket message parsing error', e);
          }
        };

        socket.onclose = () => {
          setWsConnected(false);
          retryTimeout = setTimeout(connectWs, 3000);
        };

        socket.onerror = () => {
          socket?.close();
        };
      } catch (err) {
        retryTimeout = setTimeout(connectWs, 3000);
      }
    };

    connectWs();

    return () => {
      if (socket) socket.close();
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, [refreshIncidents, refreshVideos]);

  const dismissAlarm = () => setActiveAlarm(null);

  return (
    <DataContext.Provider
      value={{
        incidents,
        videos,
        cameras,
        health,
        activeAlarm,
        dismissAlarm,
        refreshIncidents,
        refreshVideos,
        loading,
        wsConnected,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
};
