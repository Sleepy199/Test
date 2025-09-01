import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { TimeFormat, Alarm, AlarmSound } from './types';
import Clock from './components/Clock';
import Alarms from './components/Alarms';

const ALARM_SOUNDS: AlarmSound[] = [
  { name: 'Default Beep', url: 'https://assets.mixkit.co/sfx/preview/mixkit-alarm-digital-clock-beep-989.mp3' },
  { name: 'Kitchen Timer', url: 'https://assets.mixkit.co/sfx/preview/mixkit-kitchen-timer-bleep-912.mp3' },
  { name: 'Morning Rooster', url: 'https://assets.mixkit.co/sfx/preview/mixkit-rooster-crowing-in-the-morning-2462.mp3' },
  { name: 'Gentle Bell', url: 'https://assets.mixkit.co/sfx/preview/mixkit-ui-file-notification-911.mp3' },
];

const App: React.FC = () => {
  const [time, setTime] = useState(new Date());
  const [timeFormat, setTimeFormat] = useState<TimeFormat>('24h');
  const [digitColors, setDigitColors] = useState<string[]>([
    '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'
  ]);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [isRinging, setIsRinging] = useState(false);
  const [ringingAlarm, setRingingAlarm] = useState<Alarm | null>(null);
  const [snoozedAlarm, setSnoozedAlarm] = useState<{ alarm: Alarm; until: Date } | null>(null);
  const [customAlarmSound, setCustomAlarmSound] = useState<{ name: string; url: string } | null>(() => {
    try {
      const saved = localStorage.getItem('custom-alarm-sound');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Could not load custom alarm sound from localStorage", e);
      return null;
    }
  });
  const [selectedAlarmSound, setSelectedAlarmSound] = useState<string>(() => {
    const saved = localStorage.getItem('custom-alarm-sound');
    if (saved) {
      try {
        const customSound = JSON.parse(saved);
        // Check if a previously selected sound was the custom one
        const lastSelected = localStorage.getItem('selected-alarm-sound');
        if (lastSelected === customSound.url) {
          return customSound.url;
        }
      } catch (e) {
        // Fallback to default if parsing fails
        return ALARM_SOUNDS[0].url;
      }
    }
    return ALARM_SOUNDS[0].url;
  });
  const [isVibrationEnabled, setIsVibrationEnabled] = useState(true);
  const [isSecondsColorChangeOn, setIsSecondsColorChangeOn] = useState(true);
  const [alarmVolume, setAlarmVolume] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('alarm-volume');
      const volume = saved ? parseFloat(saved) : 1;
      return Math.max(0, Math.min(1, volume)); // Ensure value is between 0 and 1
    } catch (e) {
      console.error("Could not load alarm volume from localStorage", e);
      return 1;
    }
  });
  const [customWallpaper, setCustomWallpaper] = useState<string | null>(() => {
    try {
        return localStorage.getItem('custom-wallpaper');
    } catch (e) {
        console.error("Could not load wallpaper from localStorage", e);
        return null;
    }
  });

  const alarmAudioRef = useRef<HTMLAudioElement | null>(null);
  const triggeredAlarms = useRef<Set<number>>(new Set());
  
  useEffect(() => {
    try {
        if (customAlarmSound) {
            localStorage.setItem('custom-alarm-sound', JSON.stringify(customAlarmSound));
        } else {
            localStorage.removeItem('custom-alarm-sound');
        }
    } catch (e) {
        console.error("Could not save custom sound to localStorage", e);
    }
  }, [customAlarmSound]);

  useEffect(() => {
    try {
        localStorage.setItem('alarm-volume', String(alarmVolume));
    } catch (e) {
        console.error("Could not save alarm volume to localStorage", e);
    }
  }, [alarmVolume]);

  useEffect(() => {
    try {
        if (customWallpaper) {
            localStorage.setItem('custom-wallpaper', customWallpaper);
        } else {
            localStorage.removeItem('custom-wallpaper');
        }
    } catch (e) {
        console.error("Could not save wallpaper to localStorage", e);
    }
  }, [customWallpaper]);

  useEffect(() => {
    // This effect creates and manages the audio object whenever the sound selection changes.
    if (alarmAudioRef.current) {
      alarmAudioRef.current.pause();
    }
    const audio = new Audio(selectedAlarmSound);
    audio.loop = true;
    audio.volume = alarmVolume;
    alarmAudioRef.current = audio;

    // Persist the selected sound
     try {
        localStorage.setItem('selected-alarm-sound', selectedAlarmSound);
    } catch (e) {
        console.error("Could not save selected sound to localStorage", e);
    }
  }, [selectedAlarmSound]);

  useEffect(() => {
    // This effect updates the volume on the existing audio object.
    if (alarmAudioRef.current) {
        alarmAudioRef.current.volume = alarmVolume;
    }
  }, [alarmVolume]);

  const checkAlarms = useCallback((currentTime: Date) => {
    // Check for snoozed alarm first
    if (snoozedAlarm && currentTime >= snoozedAlarm.until) {
      setIsRinging(true);
      setRingingAlarm(snoozedAlarm.alarm);
      setSnoozedAlarm(null); // Clear snooze state
      alarmAudioRef.current?.play().catch(e => console.error("Audio playback failed:", e));
      if (isVibrationEnabled && navigator.vibrate) {
        navigator.vibrate([500, 250, 500, 250, 500, 250, 500, 250]);
      }
      return; // Snoozed alarm takes priority
    }

    const currentHHMM = `${String(currentTime.getHours()).padStart(2, '0')}:${String(currentTime.getMinutes()).padStart(2, '0')}`;
    
    // Reset triggered alarms at the start of a new minute
    if (currentTime.getSeconds() === 0) {
      triggeredAlarms.current.clear();
    }

    if (isRinging) return;

    for (const alarm of alarms) {
      if (alarm.isActive && alarm.time === currentHHMM && !triggeredAlarms.current.has(alarm.id)) {
        setIsRinging(true);
        setRingingAlarm(alarm);
        triggeredAlarms.current.add(alarm.id);
        alarmAudioRef.current?.play().catch(e => console.error("Audio playback failed:", e));
        if (isVibrationEnabled && navigator.vibrate) {
          // A pulsing vibration pattern
          navigator.vibrate([500, 250, 500, 250, 500, 250, 500, 250]);
        }
        break;
      }
    }
  }, [alarms, isRinging, isVibrationEnabled, snoozedAlarm]);
  
  useEffect(() => {
    const timerId = setInterval(() => {
      const newTime = new Date();
      setTime(newTime);
      checkAlarms(newTime);
    }, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, [checkAlarms]);

  const stopAlarmSound = () => {
    setIsRinging(false);
    setRingingAlarm(null);
    alarmAudioRef.current?.pause();
    if (alarmAudioRef.current) {
      alarmAudioRef.current.currentTime = 0;
    }
    if (navigator.vibrate) {
      navigator.vibrate(0); // Stop vibration
    }
  };

  const handleDismissAlarm = () => {
    if (snoozedAlarm && ringingAlarm && snoozedAlarm.alarm.id === ringingAlarm.id) {
      setSnoozedAlarm(null);
    }
    stopAlarmSound();
  };
  
  const handleSnooze = () => {
    if (!ringingAlarm) return;

    const snoozeMinutes = 5;
    const snoozeUntil = new Date(new Date().getTime() + snoozeMinutes * 60 * 1000);
    
    setSnoozedAlarm({ alarm: ringingAlarm, until: snoozeUntil });
    stopAlarmSound();
  };
  
  const handleSetCustomSound = (name: string, url: string) => {
    const newCustomSound = { name, url };
    setCustomAlarmSound(newCustomSound);
    setSelectedAlarmSound(newCustomSound.url);
  };

  const handleRemoveCustomSound = () => {
    if (selectedAlarmSound === customAlarmSound?.url) {
        setSelectedAlarmSound(ALARM_SOUNDS[0].url);
    }
    setCustomAlarmSound(null);
  };
  
  const handleWallpaperUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            if (typeof e.target?.result === 'string') {
                setCustomWallpaper(e.target.result);
            }
        };
        reader.readAsDataURL(file);
    }
  };

  const handleRemoveWallpaper = () => {
      setCustomWallpaper(null);
  };

  const addAlarm = (time: string, name: string) => {
    const newAlarm: Alarm = {
      id: Date.now(),
      time,
      name,
      isActive: true,
    };
    setAlarms(currentAlarms => 
      [...currentAlarms, newAlarm].sort((a, b) => a.time.localeCompare(b.time))
    );
  };

  const toggleAlarm = (id: number) => {
    setAlarms(currentAlarms =>
      currentAlarms.map(alarm =>
        alarm.id === id ? { ...alarm, isActive: !alarm.isActive } : alarm
      )
    );
  };

  const deleteAlarm = (id: number) => {
    setAlarms(currentAlarms => currentAlarms.filter(alarm => alarm.id !== id));
  };

  const availableAlarmSounds = customAlarmSound 
    ? [...ALARM_SOUNDS, { name: `Custom: ${customAlarmSound.name.substring(0, 20)}${customAlarmSound.name.length > 20 ? '...' : ''}`, url: customAlarmSound.url }] 
    : ALARM_SOUNDS;

  return (
    <div
      className="relative min-h-screen bg-gray-950 text-white bg-cover bg-center"
      style={customWallpaper ? { backgroundImage: `url(${customWallpaper})` } : {}}
    >
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative min-h-screen flex flex-col items-center justify-center p-4 selection:bg-cyan-300 selection:text-cyan-900">
        <div className="relative w-full max-w-2xl mx-auto z-10">
          <Clock 
            time={time} 
            timeFormat={timeFormat}
            setTimeFormat={setTimeFormat}
            digitColors={digitColors}
            setDigitColors={setDigitColors}
            alarmSounds={availableAlarmSounds}
            selectedAlarmSound={selectedAlarmSound}
            setSelectedAlarmSound={setSelectedAlarmSound}
            isRinging={isRinging}
            snoozedAlarm={snoozedAlarm}
            isVibrationEnabled={isVibrationEnabled}
            setIsVibrationEnabled={setIsVibrationEnabled}
            isSecondsColorChangeOn={isSecondsColorChangeOn}
            setIsSecondsColorChangeOn={setIsSecondsColorChangeOn}
            onSetCustomSound={handleSetCustomSound}
            onRemoveCustomSound={handleRemoveCustomSound}
            hasCustomSound={!!customAlarmSound}
            alarmVolume={alarmVolume}
            setAlarmVolume={setAlarmVolume}
            onWallpaperUpload={handleWallpaperUpload}
            onRemoveWallpaper={handleRemoveWallpaper}
            hasCustomWallpaper={!!customWallpaper}
          />
          <Alarms 
            alarms={alarms} 
            addAlarm={addAlarm}
            toggleAlarm={toggleAlarm}
            deleteAlarm={deleteAlarm}
            timeFormat={timeFormat} 
            snoozedAlarm={snoozedAlarm}
          />
        </div>

        {isRinging && ringingAlarm && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4"
            role="alertdialog"
            aria-labelledby="alarm-modal-title"
            aria-describedby="alarm-modal-description"
            aria-modal="true"
          >
            <div className="bg-white rounded-lg p-10 md:p-12 shadow-2xl text-gray-900 text-center w-full max-w-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-red-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" role="img" aria-label="Alarm Bell Icon">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <h2 id="alarm-modal-title" className="text-3xl font-bold mb-2">Alarm!</h2>
              <p id="alarm-modal-description" className="text-lg mb-6">{ringingAlarm.name || 'Time to wake up!'}</p>
              <div className="flex justify-center items-center gap-4">
                <button 
                  onClick={handleSnooze}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3 px-6 rounded-lg transition-transform transform hover:scale-105"
                  aria-label="Snooze alarm for 5 minutes"
                >
                  Snooze (5m)
                </button>
                <button 
                  onClick={handleDismissAlarm}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-8 rounded-lg transition-transform transform hover:scale-105 animate-pulse"
                  aria-label="Dismiss alarm"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;