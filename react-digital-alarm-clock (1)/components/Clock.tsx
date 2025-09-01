import React, { useState, useMemo, useEffect } from 'react';
import type { TimeFormat, Alarm, AlarmSound } from '../types';

interface ClockProps {
  time: Date;
  timeFormat: TimeFormat;
  setTimeFormat: (format: TimeFormat) => void;
  digitColors: string[];
  setDigitColors: (colors: string[] | ((prevColors: string[]) => string[])) => void;
  alarmSounds: AlarmSound[];
  selectedAlarmSound: string;
  setSelectedAlarmSound: (url: string) => void;
  isRinging: boolean;
  snoozedAlarm: { alarm: Alarm; until: Date } | null;
  isVibrationEnabled: boolean;
  setIsVibrationEnabled: (enabled: boolean) => void;
  isSecondsColorChangeOn: boolean;
  setIsSecondsColorChangeOn: (enabled: boolean) => void;
  onSetCustomSound: (name: string, url: string) => void;
  onRemoveCustomSound: () => void;
  hasCustomSound: boolean;
  alarmVolume: number;
  setAlarmVolume: (volume: number) => void;
  onWallpaperUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveWallpaper: () => void;
  hasCustomWallpaper: boolean;
}

const Clock: React.FC<ClockProps> = ({ 
  time, 
  timeFormat, 
  setTimeFormat, 
  digitColors, 
  setDigitColors,
  alarmSounds,
  selectedAlarmSound,
  setSelectedAlarmSound,
  isRinging,
  snoozedAlarm,
  isVibrationEnabled,
  setIsVibrationEnabled,
  isSecondsColorChangeOn,
  setIsSecondsColorChangeOn,
  onSetCustomSound,
  onRemoveCustomSound,
  hasCustomSound,
  alarmVolume,
  setAlarmVolume,
  onWallpaperUpload,
  onRemoveWallpaper,
  hasCustomWallpaper
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);
  const [playingPreviewUrl, setPlayingPreviewUrl] = useState<string | null>(null);
  const [renamingSound, setRenamingSound] = useState<{ url: string; initialName: string } | null>(null);
  const [customSoundName, setCustomSoundName] = useState('');

  const formatTime = (date: Date, format: TimeFormat) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    let period = '';

    if (format === '12h') {
      period = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
    }

    const h1 = String(hours).padStart(2, '0')[0];
    const h2 = String(hours).padStart(2, '0')[1];
    const m1 = String(minutes).padStart(2, '0')[0];
    const m2 = String(minutes).padStart(2, '0')[1];
    const s1 = String(seconds).padStart(2, '0')[0];
    const s2 = String(seconds).padStart(2, '0')[1];

    return { h1, h2, m1, m2, s1, s2, period };
  };
  
  const formatSnoozeTime = (date: Date, format: TimeFormat) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    let period = '';

    if (format === '12h') {
      period = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      return `${hours}:${String(minutes).padStart(2, '0')} ${period}`;
    }
    
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  };

  const formattedTime = useMemo(() => formatTime(time, timeFormat), [time, timeFormat]);
  const digits = [formattedTime.h1, formattedTime.h2, formattedTime.m1, formattedTime.m2, formattedTime.s1, formattedTime.s2];

  const handleColorChange = (index: number, color: string) => {
    const newColors = [...digitColors];
    newColors[index] = color;
    setDigitColors(newColors);
  };

  const digitLabels = ["Hour 1", "Hour 2", "Minute 1", "Minute 2", "Second 1", "Second 2"];

  // Cleanup preview audio when settings are closed or component unmounts
  useEffect(() => {
    if (!isSettingsOpen && previewAudio) {
      previewAudio.pause();
      setPreviewAudio(null);
      setPlayingPreviewUrl(null);
    }
  }, [isSettingsOpen, previewAudio]);
  
  const togglePreview = (sound: AlarmSound) => {
    if (previewAudio && playingPreviewUrl === sound.url) {
      previewAudio.pause();
      setPreviewAudio(null);
      setPlayingPreviewUrl(null);
    } else {
      if (previewAudio) {
        previewAudio.pause();
      }
      const audio = new Audio(sound.url);
      audio.volume = alarmVolume;
      audio.play().catch(e => console.error("Audio preview failed:", e));
      
      audio.onended = () => {
        setPlayingPreviewUrl(null);
        setPreviewAudio(null);
      };

      setPreviewAudio(audio);
      setPlayingPreviewUrl(sound.url);
    }
  };

  useEffect(() => {
    if (!isSecondsColorChangeOn) {
      return; // Do nothing if the effect is turned off
    }

    const intervalId = setInterval(() => {
      setDigitColors(prevColors => {
        const newColors = [...prevColors];
        newColors[4] = `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`;
        newColors[5] = `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`;
        return newColors;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isSecondsColorChangeOn, setDigitColors]);
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (typeof e.target?.result === 'string') {
          setRenamingSound({ url: e.target.result, initialName: file.name });
          setCustomSoundName(file.name);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveCustomSound = () => {
    if (renamingSound) {
      onSetCustomSound(customSoundName, renamingSound.url);
      setRenamingSound(null);
      setCustomSoundName('');
    }
  };

  const handleCancelRename = () => {
    setRenamingSound(null);
    setCustomSoundName('');
  };

  const textShadowStyle = { textShadow: '0 2px 8px rgba(0, 0, 0, 0.75)' };

  return (
    <div className={`bg-transparent rounded-lg p-6 mb-4 transition-all ${isRinging ? 'ring-4 ring-red-500 animate-pulse' : ''}`}>
      <div className="flex justify-center items-center relative font-mono text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight">
        <span style={{ color: digitColors[0], ...textShadowStyle }}>{digits[0]}</span>
        <span style={{ color: digitColors[1], ...textShadowStyle }}>{digits[1]}</span>
        <span className="text-gray-400 animate-pulse mx-1 sm:mx-2" style={textShadowStyle}>:</span>
        <span style={{ color: digitColors[2], ...textShadowStyle }}>{digits[2]}</span>
        <span style={{ color: digitColors[3], ...textShadowStyle }}>{digits[3]}</span>
        <span className="text-gray-400 animate-pulse mx-1 sm:mx-2" style={textShadowStyle}>:</span>
        <span style={{ color: digitColors[4], ...textShadowStyle }}>{digits[4]}</span>
        <span style={{ color: digitColors[5], ...textShadowStyle }}>{digits[5]}</span>
        
        {timeFormat === '12h' && (
          <span className="text-2xl sm:text-3xl md:text-4xl ml-2 sm:ml-4 font-sans self-end" style={textShadowStyle}>
            {formattedTime.period}
          </span>
        )}
      </div>
       {snoozedAlarm && (
        <div className="flex items-center justify-center gap-2 mt-3 text-yellow-400 text-base font-semibold animate-pulse" style={textShadowStyle}>
           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
            </svg>
          <span>Snoozed until {formatSnoozeTime(snoozedAlarm.until, timeFormat)}</span>
        </div>
      )}
      <div className="flex justify-end mt-4">
          <button 
              onClick={() => setIsSettingsOpen(!isSettingsOpen)} 
              className="p-3 rounded-full hover:bg-white/10 transition-colors"
              aria-label="Toggle Settings"
              aria-expanded={isSettingsOpen}
          >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
          </button>
      </div>
      {isSettingsOpen && (
          <div className="border-t border-gray-700 mt-4 pt-4 bg-black/20 backdrop-blur-sm rounded-lg p-4 space-y-6">
              
              {/* General Settings */}
              <div className="space-y-4">
                  <h3 className="text-base font-medium text-gray-400 uppercase tracking-wider">General</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                          <label className="block text-sm font-medium text-gray-400 mb-2">Time Format</label>
                          <div className="flex items-center bg-black/20 rounded-lg p-1">
                              <button onClick={() => setTimeFormat('24h')} aria-pressed={timeFormat === '24h'} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${timeFormat === '24h' ? 'bg-cyan-500 text-white' : 'text-gray-300 hover:bg-white/5'}`}>24-Hour</button>
                              <button onClick={() => setTimeFormat('12h')} aria-pressed={timeFormat === '12h'} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${timeFormat === '12h' ? 'bg-cyan-500 text-white' : 'text-gray-300 hover:bg-white/5'}`}>12-Hour</button>
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-gray-400 mb-2">Vibration</label>
                          <div className="flex items-center bg-black/20 rounded-lg p-1">
                              <button onClick={() => setIsVibrationEnabled(true)} aria-pressed={isVibrationEnabled} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${isVibrationEnabled ? 'bg-cyan-500 text-white' : 'text-gray-300 hover:bg-white/5'}`}>On</button>
                              <button onClick={() => setIsVibrationEnabled(false)} aria-pressed={!isVibrationEnabled} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${!isVibrationEnabled ? 'bg-cyan-500 text-white' : 'text-gray-300 hover:bg-white/5'}`}>Off</button>
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-gray-400 mb-2">Seconds FX</label>
                          <div className="flex items-center bg-black/20 rounded-lg p-1">
                              <button onClick={() => setIsSecondsColorChangeOn(true)} aria-pressed={isSecondsColorChangeOn} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${isSecondsColorChangeOn ? 'bg-cyan-500 text-white' : 'text-gray-300 hover:bg-white/5'}`}>On</button>
                              <button onClick={() => setIsSecondsColorChangeOn(false)} aria-pressed={!isSecondsColorChangeOn} className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors ${!isSecondsColorChangeOn ? 'bg-cyan-500 text-white' : 'text-gray-300 hover:bg-white/5'}`}>Off</button>
                          </div>
                      </div>
                  </div>
              </div>

              {/* Sound Settings */}
              <div className="space-y-4">
                  <h3 className="text-base font-medium text-gray-400 uppercase tracking-wider">Sound</h3>
                  <div>
                      <label htmlFor="volume-slider" className="block text-sm font-medium text-gray-400 mb-2">
                        Alarm Volume: <span className="font-bold text-white">{Math.round(alarmVolume * 100)}%</span>
                      </label>
                      <input
                          id="volume-slider"
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={alarmVolume}
                          onChange={(e) => setAlarmVolume(parseFloat(e.target.value))}
                          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                          aria-label="Alarm volume"
                          aria-valuetext={`${Math.round(alarmVolume * 100)}%`}
                      />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Alarm Sound</label>
                    {renamingSound ? (
                      <div className="space-y-3 bg-black/20 p-3 rounded-md border border-cyan-500">
                        <label htmlFor="custom-sound-name" className="block text-sm font-medium text-white">
                          Name your custom sound
                        </label>
                        <input
                          id="custom-sound-name"
                          type="text"
                          value={customSoundName}
                          onChange={(e) => setCustomSoundName(e.target.value)}
                          className="bg-black/30 border border-gray-600 rounded-md px-3 py-2 text-white w-full"
                          placeholder="Enter a name"
                          aria-label="Custom sound name"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={handleCancelRename} className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-md transition-colors text-sm">
                            Cancel
                          </button>
                          <button onClick={handleSaveCustomSound} className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-md transition-colors text-sm">
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                          <div className="space-y-2 rounded-md bg-black/20 border border-gray-600 p-2">
                              {alarmSounds.map(sound => (
                                  <div 
                                      key={sound.url} 
                                      className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${selectedAlarmSound === sound.url ? 'bg-cyan-500/30' : 'hover:bg-white/5'}`}
                                      onClick={() => setSelectedAlarmSound(sound.url)}
                                      role="radio"
                                      aria-checked={selectedAlarmSound === sound.url}
                                      tabIndex={0}
                                      onKeyDown={(e) => e.key === 'Enter' || e.key === ' ' ? setSelectedAlarmSound(sound.url) : null}
                                  >
                                      <span className="text-white text-sm">{sound.name}</span>
                                      <button 
                                          type="button" 
                                          onClick={(e) => { e.stopPropagation(); togglePreview(sound); }}
                                          className="p-2 rounded-full hover:bg-white/10 text-gray-300"
                                          aria-label={`Preview sound ${sound.name}`}
                                      >
                                          {playingPreviewUrl === sound.url ? (
                                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 00-1 1v2a1 1 0 102 0V9a1 1 0 00-1-1zm6 0a1 1 0 00-1 1v2a1 1 0 102 0V9a1 1 0 00-1-1z" clipRule="evenodd" />
                                              </svg>
                                          ) : (
                                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                              </svg>
                                          )}
                                      </button>
                                  </div>
                              ))}
                          </div>
                          <div className="flex items-center gap-2">
                              <label
                                  htmlFor="sound-upload"
                                  className="flex-1 text-center bg-gray-600/50 hover:bg-gray-500/50 text-white font-semibold py-2 px-4 rounded-md transition-colors cursor-pointer text-sm"
                              >
                                  Upload Custom Sound
                              </label>
                              <input
                                  id="sound-upload"
                                  type="file"
                                  className="hidden"
                                  accept="audio/*"
                                  onChange={handleFileSelect}
                                  onClick={(event) => { (event.target as HTMLInputElement).value = '' }}
                              />
                              {hasCustomSound && (
                                  <button
                                      onClick={onRemoveCustomSound}
                                      className="bg-red-500 hover:bg-red-600 text-white font-semibold p-2 rounded-md transition-colors"
                                      aria-label="Remove custom sound"
                                  >
                                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                                      </svg>
                                  </button>
                              )}
                          </div>
                      </div>
                    )}
                </div>
              </div>

              {/* Visual Settings */}
              <div className="space-y-4">
                  <h3 className="text-base font-medium text-gray-400 uppercase tracking-wider">Visuals</h3>
                  <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Digit Colors</label>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                          {digitColors.map((color, index) => (
                              <div key={index} className="flex flex-col items-center">
                                  <label htmlFor={`color-picker-${index}`} className="text-xs text-gray-500 mb-1">{digitLabels[index]}</label>
                                  <input 
                                      id={`color-picker-${index}`}
                                      type="color" 
                                      value={color} 
                                      onChange={(e) => handleColorChange(index, e.target.value)}
                                      className="w-12 h-12 p-0 border-none rounded-md cursor-pointer bg-transparent"
                                      aria-label={`Set color for ${digitLabels[index]}`}
                                  />
                              </div>
                          ))}
                      </div>
                  </div>
                   <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Custom Background</label>
                      <div className="flex items-center gap-2">
                          <label
                              htmlFor="wallpaper-upload"
                              className="flex-1 text-center bg-gray-600/50 hover:bg-gray-500/50 text-white font-semibold py-2 px-4 rounded-md transition-colors cursor-pointer text-sm"
                          >
                              Upload Image
                          </label>
                          <input
                              id="wallpaper-upload"
                              type="file"
                              className="hidden"
                              accept="image/*"
                              onChange={onWallpaperUpload}
                              onClick={(event) => { (event.target as HTMLInputElement).value = '' }}
                          />
                          {hasCustomWallpaper && (
                              <button
                                  onClick={onRemoveWallpaper}
                                  className="bg-red-500 hover:bg-red-600 text-white font-semibold p-2 rounded-md transition-colors"
                                  aria-label="Remove custom wallpaper"
                              >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                                  </svg>
                              </button>
                          )}
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Clock;