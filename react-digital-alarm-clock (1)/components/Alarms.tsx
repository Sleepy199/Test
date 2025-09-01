import React, { useState, useEffect } from 'react';
import type { Alarm, TimeFormat } from '../types';

interface AlarmsProps {
  alarms: Alarm[];
  addAlarm: (time: string, name:string) => void;
  toggleAlarm: (id: number) => void;
  deleteAlarm: (id: number) => void;
  timeFormat: TimeFormat;
  snoozedAlarm: { alarm: Alarm; until: Date } | null;
}

const Alarms: React.FC<AlarmsProps> = ({ alarms, addAlarm, toggleAlarm, deleteAlarm, timeFormat, snoozedAlarm }) => {
  const [hour, setHour] = useState('07');
  const [minute, setMinute] = useState('00');
  const [period, setPeriod] = useState('AM');
  const [newAlarmName, setNewAlarmName] = useState('');

  // Reset the time picker to a default value whenever the time format changes
  useEffect(() => {
    if (timeFormat === '12h') {
      setHour('7');
      setPeriod('AM');
    } else {
      setHour('07');
    }
    setMinute('00');
  }, [timeFormat]);


  const handleAddAlarm = (e: React.FormEvent) => {
    e.preventDefault();

    // Convert picker state to a 24-hour "HH:MM" string for consistent storage
    let hours24 = parseInt(hour, 10);
    if (timeFormat === '12h') {
      if (period === 'PM' && hours24 < 12) {
        hours24 += 12;
      }
      if (period === 'AM' && hours24 === 12) { // Handle 12 AM (midnight)
        hours24 = 0;
      }
    }

    const newAlarmTime24H = `${String(hours24).padStart(2, '0')}:${minute}`;

    const { time: displayTime, period: displayPeriod } = formatAlarmTime(newAlarmTime24H, timeFormat);
    const formattedName = `Alarm at ${displayTime}${displayPeriod ? ` ${displayPeriod}` : ''}`;

    addAlarm(newAlarmTime24H, newAlarmName || formattedName);
    setNewAlarmName('');
  };

  const formatAlarmTime = (time: string, format: TimeFormat): { time: string; period?: string } => {
    if (!time) return { time: ''};
    const [hourStr, minuteStr] = time.split(':');
    const hours = parseInt(hourStr, 10);
    const minutes = parseInt(minuteStr, 10);

    if (format === '24h') {
      return { time: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}` };
    }
    
    const period = hours >= 12 ? 'PM' : 'AM';
    let formattedHours = hours % 12;
    if (formattedHours === 0) {
      formattedHours = 12;
    }

    return {
      time: `${formattedHours}:${String(minutes).padStart(2, '0')}`,
      period,
    };
  };
  
  const formatSnoozeTime = (date: Date, format: TimeFormat) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    let period = '';

    if (format === '12h') {
      period = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${hours}:${String(minutes).padStart(2, '0')} ${period}`;
    }
    
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  };

  const AlarmItem: React.FC<{ alarm: Alarm }> = ({ alarm }) => {
    const { time: displayTime, period } = formatAlarmTime(alarm.time, timeFormat);
    const isSnoozed = snoozedAlarm?.alarm.id === alarm.id;
    const alarmLabel = alarm.name || `${displayTime}${period ? ` ${period}` : ''}`;
    
    return (
      <div className={`flex items-center justify-between py-3 transition-opacity ${alarm.isActive ? 'opacity-100' : 'opacity-60'} ${isSnoozed ? 'border-l-4 border-yellow-400 pl-4' : ''}`}>
        <div>
          <div className="flex items-baseline">
            <p className={`text-2xl font-mono ${alarm.isActive ? 'text-white' : 'text-gray-400'}`}>{displayTime}</p>
            {period && <p className={`ml-2 text-base ${alarm.isActive ? 'text-gray-300' : 'text-gray-400'}`}>{period}</p>}
          </div>
          <p className={`text-sm ${alarm.isActive ? 'text-gray-300' : 'text-gray-400'}`}>{alarm.name}</p>
          {isSnoozed && snoozedAlarm && (
             <p className="text-xs text-yellow-400 mt-1">
                Snoozed until {formatSnoozeTime(snoozedAlarm.until, timeFormat)}
             </p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => toggleAlarm(alarm.id)}
            role="switch"
            aria-checked={alarm.isActive}
            aria-label={`Toggle alarm for ${alarmLabel}`}
            className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${alarm.isActive ? 'bg-cyan-500' : 'bg-gray-600'}`}
          >
            <span
              aria-hidden="true"
              className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${alarm.isActive ? 'translate-x-6' : 'translate-x-1'}`}
            />
          </button>
          <button 
            onClick={() => deleteAlarm(alarm.id)} 
            className="p-3 rounded-full hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors" 
            aria-label={`Delete alarm for ${alarmLabel}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    );
  };

  const selectClassName = "bg-black/20 backdrop-blur-sm border border-gray-600 rounded-md py-2 text-white focus:ring-cyan-500 focus:border-cyan-500 text-center";

  return (
    <div className="bg-transparent rounded-lg p-6">
      <form onSubmit={handleAddAlarm} className="flex flex-col sm:flex-row gap-4 items-center mb-6 p-4 rounded-lg bg-black/20 backdrop-blur-sm">
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {timeFormat === '12h' ? (
            <>
              <select value={hour} onChange={(e) => setHour(e.target.value)} className={`${selectClassName} px-3`} aria-label="Hour">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <span className="text-gray-500">:</span>
              <select value={minute} onChange={(e) => setMinute(e.target.value)} className={`${selectClassName} px-2`} aria-label="Minute">
                {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={period} onChange={(e) => setPeriod(e.target.value)} className={`${selectClassName} px-3`} aria-label="Period">
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </>
          ) : (
            <>
              <select value={hour} onChange={(e) => setHour(e.target.value)} className={`${selectClassName} px-2`} aria-label="Hour">
                {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <span className="text-gray-500">:</span>
              <select value={minute} onChange={(e) => setMinute(e.target.value)} className={`${selectClassName} px-2`} aria-label="Minute">
                {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </>
          )}
        </div>
        <input 
          type="text"
          value={newAlarmName}
          onChange={(e) => setNewAlarmName(e.target.value)}
          placeholder="Alarm name (optional)"
          className="bg-black/20 backdrop-blur-sm border border-gray-600 rounded-md px-3 py-2 text-white w-full"
          aria-label="New alarm name"
        />
        <button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-md transition-colors flex-shrink-0 w-full sm:w-auto">
          Add Alarm
        </button>
      </form>
      <div className="space-y-2">
        {alarms.length > 0 ? (
          alarms.map(alarm => <AlarmItem key={alarm.id} alarm={alarm} />)
        ) : (
          <p className="text-center text-gray-500 py-4">No alarms set.</p>
        )}
      </div>
    </div>
  );
};

export default Alarms;