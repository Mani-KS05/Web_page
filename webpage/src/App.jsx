import React, { useState, useEffect, useRef } from 'react';

const App = () => {
  // ===== DEFAULT DATA =====
  const defaultContainers = [
    { 
      id: 1, 
      schedules: [
        { days: ['Monday','Tuesday','Wednesday','Thursday','Friday'], pills: 2, times: ['08:00', '20:00'] },
        { days: ['Saturday','Sunday'], pills: 1, times: ['10:00'] }
      ]
    },
    { id: 2, schedules: [{ days: ['Tuesday','Thursday'], pills: 1, times: ['08:00'] }] },
    { id: 3, schedules: [] },
    { id: 4, schedules: [] },
  ];

  // ===== LOAD FROM localStorage OR USE DEFAULT =====
  const loadContainers = () => {
    try {
      const saved = localStorage.getItem('meditrack_schedules');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Validate that parsed data has the correct structure
        if (Array.isArray(parsed) && parsed.length === 4) {
          return parsed;
        }
      }
    } catch (e) {
      console.log('Error loading saved data, using defaults');
    }
    return defaultContainers;
  };

  const [containers, setContainers] = useState(loadContainers);
  const [editingSchedule, setEditingSchedule] = useState({
    containerId: null,
    index: null,
    selectedDays: [],
    dayConfigs: {},
    isAdding: false,
    isEditing: false
  });

  const [visibleCards, setVisibleCards] = useState({});
  const cardRefs = useRef({});

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayShort = { Monday:'Mon', Tuesday:'Tue', Wednesday:'Wed', Thursday:'Thu', Friday:'Fri', Saturday:'Sat', Sunday:'Sun' };

  // ===== SAVE TO localStorage WHENEVER CONTAINERS CHANGE =====
  useEffect(() => {
    try {
      localStorage.setItem('meditrack_schedules', JSON.stringify(containers));
    } catch (e) {
      console.log('Error saving data');
    }
  }, [containers]);

  // ===== SCROLL ANIMATION =====
  useEffect(() => {
    const handleScroll = () => {
      const newVisible = {};
      Object.keys(cardRefs.current).forEach((key) => {
        const element = cardRefs.current[key];
        if (element) {
          const rect = element.getBoundingClientRect();
          const windowHeight = window.innerHeight;
          const isVisible = rect.top < windowHeight - 80 && rect.bottom > 80;
          newVisible[key] = isVisible;
        }
      });
      setVisibleCards(newVisible);
    };

    setTimeout(handleScroll, 100);

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleScroll);
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [containers]);

  // ===== CLEAR SAVED DATA (for testing) =====
  const clearSavedData = () => {
    if (window.confirm('Delete all saved schedules?')) {
      localStorage.removeItem('meditrack_schedules');
      setContainers(defaultContainers);
    }
  };

  // ===== SCHEDULE CRUD OPERATIONS =====
  const addSchedule = (containerId) => {
    setEditingSchedule({
      containerId,
      index: null,
      selectedDays: [],
      dayConfigs: {},
      isAdding: true,
      isEditing: true
    });
  };

  const editSchedule = (containerId, index) => {
    const container = containers.find(c => c.id === containerId);
    if (!container) return;
    
    const schedule = container.schedules[index];
    if (!schedule) return;

    const dayConfigs = {};
    
    if (schedule.isMultiDay) {
      Object.keys(schedule.dayConfigs).forEach(day => {
        dayConfigs[day] = {
          pills: schedule.dayConfigs[day].pills,
          times: [...schedule.dayConfigs[day].times]
        };
      });
    } else {
      schedule.days.forEach(day => {
        dayConfigs[day] = {
          pills: schedule.pills,
          times: [...schedule.times]
        };
      });
    }

    setEditingSchedule({
      containerId,
      index,
      selectedDays: [...schedule.days],
      dayConfigs: dayConfigs,
      isAdding: false,
      isEditing: true
    });
  };

  const deleteSchedule = (containerId, index) => {
    if (window.confirm('Delete this schedule?')) {
      setContainers(prev => prev.map(c =>
        c.id === containerId
          ? { ...c, schedules: c.schedules.filter((_, i) => i !== index) }
          : c
      ));
    }
  };

  const toggleDay = (day) => {
    setEditingSchedule(prev => {
      const isSelected = prev.selectedDays.includes(day);
      let newSelectedDays;
      let newDayConfigs = { ...prev.dayConfigs };

      if (isSelected) {
        newSelectedDays = prev.selectedDays.filter(d => d !== day);
        delete newDayConfigs[day];
      } else {
        newSelectedDays = [...prev.selectedDays, day];
        newDayConfigs[day] = { pills: 1, times: ['08:00'] };
      }

      return {
        ...prev,
        selectedDays: newSelectedDays,
        dayConfigs: newDayConfigs
      };
    });
  };

  const updateDayPills = (day, value) => {
    setEditingSchedule(prev => ({
      ...prev,
      dayConfigs: {
        ...prev.dayConfigs,
        [day]: { ...prev.dayConfigs[day], pills: parseInt(value) || 1 }
      }
    }));
  };

  const updateDayTime = (day, timeIndex, value) => {
    setEditingSchedule(prev => {
      const newTimes = [...prev.dayConfigs[day].times];
      newTimes[timeIndex] = value;
      return {
        ...prev,
        dayConfigs: {
          ...prev.dayConfigs,
          [day]: { ...prev.dayConfigs[day], times: newTimes }
        }
      };
    });
  };

  const addDayTime = (day) => {
    setEditingSchedule(prev => ({
      ...prev,
      dayConfigs: {
        ...prev.dayConfigs,
        [day]: { ...prev.dayConfigs[day], times: [...prev.dayConfigs[day].times, '08:00'] }
      }
    }));
  };

  const removeDayTime = (day, timeIndex) => {
    setEditingSchedule(prev => {
      const newTimes = prev.dayConfigs[day].times.filter((_, i) => i !== timeIndex);
      return {
        ...prev,
        dayConfigs: {
          ...prev.dayConfigs,
          [day]: { ...prev.dayConfigs[day], times: newTimes }
        }
      };
    });
  };

  const saveSchedule = () => {
    const { containerId, index, selectedDays, dayConfigs, isAdding } = editingSchedule;

    if (selectedDays.length === 0) {
      alert('Please select at least one day.');
      return;
    }

    for (const day of selectedDays) {
      if (!dayConfigs[day] || dayConfigs[day].times.length === 0) {
        alert(`Please add at least one time for ${day}.`);
        return;
      }
    }

    const firstDay = selectedDays[0];
    const firstPills = dayConfigs[firstDay].pills;
    const firstTimes = JSON.stringify(dayConfigs[firstDay].times);
    const allSame = selectedDays.every(day => 
      dayConfigs[day].pills === firstPills && 
      JSON.stringify(dayConfigs[day].times) === firstTimes
    );

    let newSchedule;
    if (allSame) {
      newSchedule = {
        days: selectedDays,
        pills: firstPills,
        times: [...dayConfigs[firstDay].times]
      };
    } else {
      newSchedule = {
        days: selectedDays,
        dayConfigs: dayConfigs,
        isMultiDay: true
      };
    }

    setContainers(prev => prev.map(c => {
      if (c.id !== containerId) return c;
      const updatedSchedules = isAdding
        ? [...c.schedules, newSchedule]
        : c.schedules.map((s, i) => i === index ? newSchedule : s);
      return { ...c, schedules: updatedSchedules };
    }));

    cancelEdit();
  };

  const cancelEdit = () => {
    setEditingSchedule({
      containerId: null,
      index: null,
      selectedDays: [],
      dayConfigs: {},
      isAdding: false,
      isEditing: false
    });
  };

  const renderScheduleDisplay = (schedule) => {
    if (schedule.isMultiDay) {
      return schedule.days.map(day => (
        <div key={day} className="schedule-day-detail">
          <span className="day-name">{dayShort[day]}</span>
          <span className="day-detail">
            {schedule.dayConfigs[day]?.pills || 1} pill(s) at {schedule.dayConfigs[day]?.times.join(', ') || '08:00'}
          </span>
        </div>
      ));
    } else {
      return (
        <>
          <div className="schedule-item">
            <span className="label">DAYS</span>
            <span className="value">
              {schedule.days.length === 7 ? 'Everyday' : schedule.days.map(d => dayShort[d]).join(', ')}
            </span>
          </div>
          <div className="schedule-item">
            <span className="label">PILLS</span>
            <span className="value">{schedule.pills}</span>
          </div>
          <div className="schedule-item">
            <span className="label">TIMES</span>
            <span className="value">{schedule.times.join(', ')}</span>
          </div>
        </>
      );
    }
  };

  const isEditingModalOpen = editingSchedule.isEditing;

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <h1>🧬 MediTrack IoT Dispenser</h1>
          <p className="subtitle">Smart Medication Management — Per-Day Scheduling</p>
        </div>
        <div className="header-right">
          <button className="btn-clear" onClick={clearSavedData} title="Clear all saved schedules">
            🗑️ Clear Saved
          </button>
          <span className="save-status">💾 Auto-saved</span>
        </div>
      </header>

      <main className="main">
        <div className="dashboard">
          {containers.map((container, containerIndex) => {
            const cardKey = `container-${container.id}`;
            const isVisible = visibleCards[cardKey] ?? false;
            
            return (
              <div
                key={container.id}
                ref={(el) => (cardRefs.current[cardKey] = el)}
                className={`container-card animated-card ${isVisible ? 'visible' : 'hidden'}`}
                style={{ transitionDelay: `${containerIndex * 0.15}s` }}
              >
                <div className="container-header">
                  <h2>Container {container.id}</h2>
                  <div className="container-actions">
                    <button className="btn-add" onClick={() => addSchedule(container.id)}>
                      + Add Schedule
                    </button>
                    <button className="btn-settings">⚙️</button>
                  </div>
                </div>

                {container.schedules.length === 0 ? (
                  <div className="empty-state">No schedules added</div>
                ) : (
                  container.schedules.map((schedule, idx) => (
                    <div key={idx} className="schedule-card">
                      <div className="schedule-row">
                        {renderScheduleDisplay(schedule)}
                      </div>
                      <div className="schedule-actions">
                        <button className="btn-edit" onClick={() => editSchedule(container.id, idx)}>
                          Edit
                        </button>
                        <button className="btn-delete" onClick={() => deleteSchedule(container.id, idx)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </main>

      {isEditingModalOpen && (
        <div className="overlay">
          <div className="modal modal-wide">
            <div className="modal-header">
              <h3>{editingSchedule.isAdding ? 'Add Schedule' : 'Edit Schedule'}</h3>
              <button className="btn-close" onClick={cancelEdit}>✕</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>Select Days</label>
                <div className="day-grid">
                  {weekDays.map(day => (
                    <button
                      key={day}
                      className={`day-btn ${editingSchedule.selectedDays.includes(day) ? 'active' : ''}`}
                      onClick={() => toggleDay(day)}
                    >
                      {dayShort[day]}
                    </button>
                  ))}
                </div>
              </div>

              {editingSchedule.selectedDays.length > 0 && (
                <div className="form-group">
                  <label>Configure Each Day</label>
                  <div className="day-config-list">
                    {editingSchedule.selectedDays.map(day => {
                      const config = editingSchedule.dayConfigs[day];
                      if (!config) return null;
                      return (
                        <div key={day} className="day-config-item">
                          <div className="day-config-header">
                            <span className="day-config-name">{day}</span>
                          </div>
                          <div className="day-config-body">
                            <div className="day-pills-group">
                              <label>Pills</label>
                              <input
                                type="number"
                                min="1"
                                max="10"
                                value={config.pills || 1}
                                onChange={(e) => updateDayPills(day, e.target.value)}
                                className="input-number-sm"
                              />
                            </div>
                            <div className="day-times-group">
                              <label>Times</label>
                              {config.times.map((time, tIdx) => (
                                <div key={tIdx} className="time-input-group">
                                  <input
                                    type="time"
                                    value={time}
                                    onChange={(e) => updateDayTime(day, tIdx, e.target.value)}
                                    className="input-time-sm"
                                  />
                                  {config.times.length > 1 && (
                                    <button className="btn-remove-time" onClick={() => removeDayTime(day, tIdx)}>✕</button>
                                  )}
                                </div>
                              ))}
                              <button className="btn-add-time-sm" onClick={() => addDayTime(day)}>
                                + Add Time
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn-cancel" onClick={cancelEdit}>Cancel</button>
              <button className="btn-save" onClick={saveSchedule}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;