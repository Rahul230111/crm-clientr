import React, { useState, useEffect } from "react"
import "./Task.css"
import axios from "../../api/axios"
import { Trash2 } from "lucide-react";

const Task = () => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    try {
      setLoading(true)
      const res = await axios.get(`/api/tasks`)
      setTasks(res.data.data)
    } catch (err) {
      console.error(err)
      alert("Failed to load tasks")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

 const fetchUsers = async () => {
  try {
    const res = await axios.get("/api/users")

    setUsers(
      res.data.filter(u => u.role === "CRM" || u.role === "Techie")
    )
  } catch (err) {
    console.error(err)
  }
}

  const [form, setForm] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    userId: "",
  })
  
  const [activeTab, setActiveTab] = useState("all")
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  // Get current date/time
  const getCurrentDateTime = () => {
    return new Date()
  }

  // Format date to be more readable
  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    if (date.toDateString() === today.toDateString()) return "Today"
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow"
    
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    })
  }

  // Check if task is overdue (date/time has passed)
  const isTaskOverdue = (task) => {
    if (task.completed) return false
    
    const taskDateTime = new Date(`${task.date}T${task.time}`)
    const now = getCurrentDateTime()
    
    return taskDateTime < now
  }

  // Check if task is today
  const isTaskToday = (task) => {
    if (task.completed) return false
    
    const taskDate = new Date(task.date)
    const today = new Date()
    
    return taskDate.toDateString() === today.toDateString()
  }

  // Check if task is upcoming (future date)
  const isTaskUpcoming = (task) => {
    if (task.completed) return false
    
    const taskDate = new Date(task.date)
    const today = new Date()
    
    // Clear times for date-only comparison
    const taskDateOnly = new Date(taskDate.getFullYear(), taskDate.getMonth(), taskDate.getDate())
    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    
    return taskDateOnly > todayOnly
  }

  // Check if task is from previous day (yesterday or earlier)
// Check if task is from previous day (yesterday or earlier)
  const isTaskPreviousDay = (task) => {
    const taskDate = new Date(task.date)
    const today = new Date()
    
    // Clear times for date-only comparison
    const taskDateOnly = new Date(
      taskDate.getFullYear(), 
      taskDate.getMonth(), 
      taskDate.getDate()
    )
    const todayOnly = new Date(
      today.getFullYear(), 
      today.getMonth(), 
      today.getDate()
    )
    
    return taskDateOnly < todayOnly
  }
  // Get task status
  const getStatus = (task) => {
    if (task.completed) return "completed"
    if (isTaskOverdue(task)) return "overdue"
    if (isTaskToday(task)) return "today"
    if (isTaskUpcoming(task)) return "upcoming"
    return "past" // For completed previous days tasks
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const addTask = async () => {
    if (!form.title || !form.date || !form.time || !form.userId) {
      alert("Please fill all required fields")
      return
    }

    try {
      await axios.post(`/api/tasks`, {
        title: form.title,
        description: form.description,
        date: form.date,
        time: form.time,
        assignedTo: form.userId,
        createdBy: form.userId
      })

      setForm({
        title: "",
        description: "",
        date: "",
        time: "",
        userId: ""
      })

      fetchTasks()
    } catch (err) {
      console.error(err)
      alert("Failed to create task")
    }
  }
  
  const toggleTaskComplete = async (task) => {
    try {
      await axios.patch(`/api/tasks/${task._id}`, {
        completed: !task.completed
      })
      fetchTasks()
    } catch (err) {
      console.error(err)
    }
  }

  const deleteTask = async (id) => {
    if (!window.confirm("Delete this task?")) return

    try {
      await axios.delete(`/api/tasks/${id}`)
      fetchTasks()
    } catch (err) {
      console.error(err)
    }
  }

  // Calculate stats
  // Calculate stats (excluding completed previous days tasks from "total")
  const stats = {
    total: tasks.filter(task => {
      const isPreviousDay = isTaskPreviousDay(task)
      return !(task.completed && isPreviousDay)
    }).length,
    today: tasks.filter(t => isTaskToday(t)).length,
    upcoming: tasks.filter(t => isTaskUpcoming(t)).length,
    overdue: tasks.filter(t => isTaskOverdue(t)).length,
    completed: tasks.filter(t => {
      const isPreviousDay = isTaskPreviousDay(t)
      return t.completed && !isPreviousDay
    }).length,
    pending: tasks.filter(t => !t.completed && !isTaskOverdue(t)).length,
  }

// Filter tasks based on active tab
const filteredTasks = tasks.filter((task) => {
  const isPreviousDay = isTaskPreviousDay(task)
  
  if (activeTab === "all") {
    // Show all tasks EXCEPT completed tasks from previous days
    if (task.completed && isPreviousDay) {
      return false // Hide completed previous days tasks
    }
    return true // Show everything else
  }
  
  if (activeTab === "today") {
    // Only show today's tasks (non-completed)
    return isTaskToday(task)
  }
  
  if (activeTab === "upcoming") {
    // Only show upcoming tasks (non-completed)
    return isTaskUpcoming(task)
  }
  
  if (activeTab === "overdue") {
    // Only show overdue tasks (non-completed)
    return isTaskOverdue(task)
  }
  
  if (activeTab === "completed") {
    // Show only completed tasks from today or future
    // Hide completed tasks from previous days
    if (task.completed && isPreviousDay) {
      return false
    }
    return task.completed
  }
  
  if (activeTab === "pending") {
    // Show pending tasks (not completed and not overdue)
    return !task.completed && !isTaskOverdue(task)
  }
  
  if (activeTab === "calendar") {
    // Show tasks for selected date
    return task.date === selectedDate
  }
  
  return true
})

  // Group tasks by date for list view (only for list view)
  const groupedTasks = filteredTasks.reduce((acc, task) => {
    const dateStr = formatDate(task.date)
    acc[dateStr] = acc[dateStr] || []
    acc[dateStr].push(task)
    return acc
  }, {})

  // Calendar functions
  const now = new Date()
  const [currentMonth, setCurrentMonth] = useState(now.getMonth())
  const [currentYear, setCurrentYear] = useState(now.getFullYear())

  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (year, month) => {
    return new Date(year, month, 1).getDay()
  }

  const getTasksForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0]
    return tasks.filter(task => task.date === dateStr)
  }

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(currentYear - 1)
    } else {
      setCurrentMonth(currentMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(currentYear + 1)
    } else {
      setCurrentMonth(currentMonth + 1)
    }
  }

  const handleDateClick = (date) => {
    setSelectedDate(date.toISOString().split('T')[0])
    setActiveTab("calendar")
  }

  // Generate calendar days
  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth)
    const firstDayOfMonth = getFirstDayOfMonth(currentYear, currentMonth)
    const days = []
    
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null)
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(currentYear, currentMonth, i)
      days.push(date)
    }
    
    return days
  }

  const calendarDays = generateCalendarDays()
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  // Helper to get user by ID
  const getUserById = (userId) => {
    return users.find(u => String(u._id) === String(userId))
  }

  return (
    <div className="task-admin-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Task Management</h1>
          <p className="page-subtitle">Assign and manage tasks for your team</p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="stats-overview">
        <div className="stat-item">
          <div className="stat-content">
            <span className="stat-label">Total Tasks</span>
            <span className="stat-number">{stats.total}</span>
          </div>
          <div className="stat-icon total">📋</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-content">
            <span className="stat-label">Today</span>
            <span className="stat-number">{stats.today}</span>
          </div>
          <div className="stat-icon today">📅</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-content">
            <span className="stat-label">Upcoming</span>
            <span className="stat-number">{stats.upcoming}</span>
          </div>
          <div className="stat-icon upcoming">⏳</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-content">
            <span className="stat-label">Overdue</span>
            <span className="stat-number">{stats.overdue}</span>
          </div>
          <div className="stat-icon overdue">⚠️</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-content">
            <span className="stat-label">Completed</span>
            <span className="stat-number">{stats.completed}</span>
          </div>
          <div className="stat-icon completed">✓</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-content">
            <span className="stat-label">Pending</span>
            <span className="stat-number">{stats.pending}</span>
          </div>
          <div className="stat-icon pending">⏱️</div>
        </div>
      </div>

      <div className="task-layout">
        {/* Left Sidebar - Quick Create Form */}
        <div className="task-sidebar">
          <div className="sidebar-card">
            <h3 className="sidebar-title">Quick Assign Task</h3>
            
            <div className="form-group">
              <label className="form-label">Task Title *</label>
              <input
                name="title"
                placeholder="Enter task title"
                value={form.title}
                onChange={handleChange}
                className="form-input"
              />
            </div>
            
            <div className="form-row">
              <div className="form-group half">
                <label className="form-label">Due Date *</label>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  className="form-input"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Time *</label>
              <input
                type="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Assigned To *</label>
              <select
                name="userId"
                value={form.userId}
                onChange={handleChange}
                className="form-select"
              >
                <option value="">Select team member</option>
                {users
                  .filter((u) => u.role === "Employee")
                  .map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                name="description"
                placeholder="Add task description..."
                value={form.description}
                onChange={handleChange}
                className="form-textarea"
                rows="2"
              />
            </div>
            
            <button className="assign-btn" onClick={addTask}>
              <span className="btn-icon">+</span>
              Assign Task
            </button>
          </div>

          {/* Calendar Widget */}
          <div className="sidebar-card calendar-widget">
            <h3 className="sidebar-title">Calendar</h3>
            <div className="calendar-header">
              <button className="calendar-nav-btn" onClick={handlePrevMonth}>‹</button>
              <span className="calendar-month">{monthNames[currentMonth]} {currentYear}</span>
              <button className="calendar-nav-btn" onClick={handleNextMonth}>›</button>
            </div>
            <div className="calendar-grid">
              {dayNames.map(day => (
                <div key={day} className="calendar-day-header">{day}</div>
              ))}
              {calendarDays.map((date, index) => {
                if (!date) {
                  return <div key={`empty-${index}`} className="calendar-day empty"></div>
                }
                
                const dateStr = date.toISOString().split('T')[0]
                const tasksForDate = getTasksForDate(date)
                const isSelected = dateStr === selectedDate
                const isToday = dateStr === new Date().toISOString().split('T')[0]
                
                return (
                  <button
                    key={dateStr}
                    className={`calendar-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${tasksForDate.length > 0 ? 'has-tasks' : ''}`}
                    onClick={() => handleDateClick(date)}
                  >
                    <span className="day-number">{date.getDate()}</span>
                    {tasksForDate.length > 0 && (
                      <div className="day-tasks-indicator">
                        <span className="tasks-count">{tasksForDate.length}</span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Main Content - Task List */}
        <div className="task-main-content">
          {/* Filter Tabs */}
          <div className="filter-section">
            <div className="filter-tabs">
              <button 
                className={`filter-tab ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All Tasks
              </button>
              <button 
                className={`filter-tab ${activeTab === 'today' ? 'active' : ''}`}
                onClick={() => setActiveTab('today')}
              >
                Today
              </button>
              <button 
                className={`filter-tab ${activeTab === 'upcoming' ? 'active' : ''}`}
                onClick={() => setActiveTab('upcoming')}
              >
                Upcoming
              </button>
              <button 
                className={`filter-tab ${activeTab === 'overdue' ? 'active' : ''}`}
                onClick={() => setActiveTab('overdue')}
              >
                Overdue
              </button>
              <button 
                className={`filter-tab ${activeTab === 'completed' ? 'active' : ''}`}
                onClick={() => setActiveTab('completed')}
              >
                Completed
              </button>
              <button 
                className={`filter-tab ${activeTab === 'pending' ? 'active' : ''}`}
                onClick={() => setActiveTab('pending')}
              >
                Pending
              </button>
              <button 
                className={`filter-tab ${activeTab === 'calendar' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedDate(new Date().toISOString().split('T')[0])
                  setActiveTab('calendar')
                }}
              >
                Calendar
              </button>
            </div>
            
            <div className="filter-info">
              <span className="task-count">{filteredTasks.length} tasks</span>
              {activeTab === 'calendar' && (
                <span className="selected-date">
                  {formatDate(selectedDate)}
                </span>
              )}
            </div>
          </div>

          {/* Task List View */}
          <div className="task-list">
            {filteredTasks.length > 0 ? (
              Object.keys(groupedTasks).length > 0 ? (
                Object.entries(groupedTasks).map(([date, tasks]) => (
                  <div key={date} className="date-group">
                    <div className="date-header">
                      <h3 className="date-title">{date}</h3>
                      <span className="date-count">{tasks.length} tasks</span>
                    </div>
                    
                    <div className="tasks-container">
                      {tasks.map((task) => {
                        const user = getUserById(task.assignedTo)
                        const status = getStatus(task)
                        
                        return (
                          <div 
                            key={task._id} 
                            className={`task-list-item ${status} ${task.completed ? 'completed' : ''}`}
                          >
                            <div className="list-item-left">
                              <input 
                                type="checkbox" 
                                className="task-check"
                                checked={task.completed}
                                onChange={() => toggleTaskComplete(task)}
                              />
                              <div className="task-info">
                                <h4 className="task-title">{task.title}</h4>
                                <div className="task-details">
                                  <span className="detail-item">
                                    <span className="detail-icon">👤</span>
                                    {user?.name || "Unassigned"}
                                  </span>
                                  <span className="detail-item">
                                    <span className="detail-icon">⏰</span>
                                    {task.time}
                                  </span>
                                  {task.description && (
                                    <span className="detail-item description">
                                      {task.description}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <div className="list-item-right">
                              <span className={`status-badge ${status}`}>
                                {status === "overdue" && "Overdue"}
                                {status === "today" && "Today"}
                                {status === "upcoming" && "Upcoming"}
                                {status === "completed" && "Completed"}
                                {status === "past" && "Past"}
                              </span>
                              <button 
                                style={{padding: "5px", backgroundColor : "white", fontWeight : "bold", border : "0px"}}
                                className="delete-btn"
                                onClick={() => deleteTask(task._id)}
                              >
                               <Trash2 size={20} color="black" />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">📋</div>
                  <h3>No tasks found</h3>
                  <p>Create a new task or try a different filter</p>
                </div>
              )
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h3>No tasks found</h3>
                <p>Create a new task or try a different filter</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Task