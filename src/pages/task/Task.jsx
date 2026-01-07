import React, { useState, useEffect } from "react"
import "./Task.css"
import axios from "../../api/axios"
import { Trash2 } from "lucide-react";

const Task = () => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null) // Add current user state

  // Get current user from localStorage on component mount
  useEffect(() => {
    fetchCurrentUser()
  }, [])

  const fetchCurrentUser = () => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setCurrentUser(parsedUser);
      } else {
        console.warn("No user found in localStorage");
        // Optional: Redirect to login if no user found
        // window.location.href = "/login";
      }
    } catch (error) {
      console.error("Error parsing user data from localStorage:", error);
      localStorage.removeItem("user"); // Clear corrupted data
    }
  }

  // Helper function to get current user ID from localStorage
  const getCurrentUserId = () => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser._id;
      }
    } catch (error) {
      console.error("Error parsing user data from localStorage:", error);
    }
    return null;
  }

  // Helper function to get current user role from localStorage
  const getCurrentUserRole = () => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser.role;
      }
    } catch (error) {
      console.error("Error parsing user data from localStorage:", error);
    }
    return null;
  }

  // Check if current user can assign tasks
  const canAssignTasks = () => {
    const userRole = getCurrentUserRole();
    if (!userRole) return false;
    return userRole === "Superadmin" || userRole === "CRM";
  }

  // Check if current user can assign to specific role
  const canAssignToUser = (targetUser) => {
    const userRole = getCurrentUserRole();
    if (!userRole || !targetUser) return false;
    
    if (userRole === "Superadmin") {
      // Superadmin can assign to CRM and Techie
      return targetUser.role === "CRM" || targetUser.role === "Techie";
    }
    
    if (userRole === "CRM") {
      // CRM can assign to Superadmin and Techie
      return targetUser.role === "Superadmin" || targetUser.role === "Techie";
    }
    
    return false;
  }

  // Check if current user can complete/delete this task
  const canModifyTask = (task) => {
    const userId = getCurrentUserId();
    const userRole = getCurrentUserRole();
    
    if (!userId || !userRole) return false;
    
    // Superadmin can modify all tasks
    if (userRole === "Superadmin") return true;
    
    // Assigned member can only complete their own tasks (once)
    // Once completed, cannot change back to incomplete
    if (String(task.assignedTo) === String(userId)) {
      return !task.completed; // Can only modify if not completed yet
    }
    
    // Creator of the task can delete (if they're Superadmin or CRM)
    if (String(task.createdBy) === String(userId) && 
        (userRole === "Superadmin" || userRole === "CRM")) {
      return true;
    }
    
    return false;
  }

  // Check if current user can delete task
  const canDeleteTask = (task) => {
    const userId = getCurrentUserId();
    const userRole = getCurrentUserRole();
    
    if (!userId || !userRole) return false;
    
    // Superadmin can delete all tasks
    if (userRole === "Superadmin") return true;
    
    // CRM can delete tasks they created
    if (userRole === "CRM" && 
        String(task.createdBy) === String(userId)) {
      return true;
    }
    
    return false;
  }

  // Get current user name for display
  const getCurrentUserName = () => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser.name || "User";
      }
    } catch (error) {
      console.error("Error parsing user data from localStorage:", error);
    }
    return "User";
  }

  // Get current user role for display
  const getCurrentUserRoleForDisplay = () => {
    return getCurrentUserRole() || "Unknown";
  }

  useEffect(() => {
    fetchTasks();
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
      setUsers(res.data.filter(u => u.role === "CRM" || u.role === "Techie" || u.role === "Superadmin"))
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
    // Get current date/time in local timezone
    return new Date();
  }

  // Format date to be more readable
    const formatDate = (dateString) => {
      // Create date from the string, assuming it's in YYYY-MM-DD format
      const [year, month, day] = dateString.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      
      // Get today's date without time
      const today = new Date();
      const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      // Get tomorrow's date
      const tomorrow = new Date(todayDate);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      // Compare dates
      if (date.getTime() === todayDate.getTime()) return "Today";
      if (date.getTime() === tomorrow.getTime()) return "Tomorrow";
      
      // Return formatted date
      return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      });
    }

  // Check if task is overdue (date/time has passed)
  const isTaskOverdue = (task) => {
    if (task.completed) return false
    
    const taskDateTime = new Date(`${task.date}T${task.time}`)
    const now = getCurrentDateTime()
    
    return taskDateTime < now
  }

  // Check if task is today (for "today" tab - non-completed only)
    const isTaskToday = (task) => {
      if (task.completed) return false;
      
      const todayStr = getTodayDateString();
      return task.date === todayStr;
    }
  // Check if date is today (regardless of completion status)
    const isDateToday = (task) => {
      const todayStr = getTodayDateString();
      return task.date === todayStr;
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
  
  const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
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
    // Check if user can assign tasks
    if (!canAssignTasks()) {
      alert("You don't have permission to assign tasks")
      return
    }

    if (!form.title || !form.date || !form.time || !form.userId) {
      alert("Please fill all required fields")
      return
    }

    // Check if current user can assign to selected user
    const selectedUser = users.find(u => String(u._id) === String(form.userId))
    if (!selectedUser || !canAssignToUser(selectedUser)) {
      alert("You don't have permission to assign tasks to this user")
      return
    }

    try {
      const currentUserId = getCurrentUserId();
      if (!currentUserId) {
        alert("User session expired. Please login again.");
        return;
      }

      await axios.post(`/api/tasks`, {
        title: form.title,
        description: form.description,
        date: form.date,
        time: form.time,
        assignedTo: form.userId,
        createdBy: currentUserId // Add createdBy field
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
    // Check if user can modify this task
    if (!canModifyTask(task)) {
      alert("You don't have permission to modify this task")
      return
    }

    // Prevent marking completed tasks as incomplete
    if (task.completed) {
      alert("Completed tasks cannot be marked as incomplete")
      return
    }

    try {
      await axios.patch(`/api/tasks/${task._id}`, {
        completed: !task.completed
      })
      fetchTasks()
    } catch (err) {
      console.error(err)
    }
  }

  const deleteTask = async (task) => {
    if (!canDeleteTask(task)) {
      alert("You don't have permission to delete this task")
      return
    }

    if (!window.confirm("Delete this task?")) return

    try {
      await axios.delete(`/api/tasks/${task._id}`)
      fetchTasks()
    } catch (err) {
      console.error(err)
    }
  }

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
      const taskDate = new Date(t.date)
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
      
      // Count completed tasks from today or future
      return t.completed && taskDateOnly >= todayOnly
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
      // Show completed tasks from today or future
      if (!task.completed) return false
      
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
      
      // Show tasks that are completed AND from today or future
      return taskDateOnly >= todayOnly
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
  // Format the date parameter to match task.date format (YYYY-MM-DD)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;
  
  return tasks.filter(task => {
    // Ensure both dates are compared in same format
    return task.date === dateStr;
  });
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
    // Create date string in YYYY-MM-DD format in local timezone
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    setSelectedDate(dateStr);
    setActiveTab("calendar");
  }

  // Generate calendar days
    const generateCalendarDays = () => {
      const daysInMonth = getDaysInMonth(currentYear, currentMonth);
      const firstDayOfMonth = getFirstDayOfMonth(currentYear, currentMonth);
      const days = [];
      
      for (let i = 0; i < firstDayOfMonth; i++) {
        days.push(null);
      }
      
      for (let i = 1; i <= daysInMonth; i++) {
        // Create date in local timezone without time component
        const date = new Date(currentYear, currentMonth, i);
        days.push(date);
      }
      
      return days;
    }

  const calendarDays = generateCalendarDays()
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  // Helper to get user by ID
  const getUserById = (userId) => {
    return users.find(u => String(u._id) === String(userId))
  }

  // Get assignable users based on current user's role
  const getAssignableUsers = () => {
    const userRole = getCurrentUserRole();
    if (!userRole) return [];
    
    return users.filter(user => canAssignToUser(user));
  }


  // Render task assignment section based on role
  const renderAssignmentSection = () => {
    const userRole = getCurrentUserRoleForDisplay();
    
    if (!canAssignTasks()) {
      return (
        <div className="sidebar-card">
          <h3 className="sidebar-title">Task Management</h3>
          <div className="permission-message">
            <p>You can only view and complete assigned tasks.</p>
            <p><strong>Role:</strong> {userRole}</p>
          </div>
        </div>
      )
    }

    const renderCalendarDay = (date, index) => {
      if (!date) {
        return <div key={`empty-${index}`} className="calendar-day empty"></div>;
      }
      
      // Format the date to match task.date format
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      const tasksForDate = getTasksForDate(date);
      const isSelected = dateStr === selectedDate;
      
      // Check if this date is today
      const todayStr = getTodayDateString();
      const isToday = dateStr === todayStr;
      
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
      );
    }

    // Then in your calendar grid rendering, use the updated function:
    {calendarDays.map((date, index) => renderCalendarDay(date, index))}

    const assignableUsers = getAssignableUsers();

    return (
      <div className="sidebar-card">
        <h3 className="sidebar-title">Quick Assign Task</h3>
        {/* <div className="user-role-info">
          <span className="role-badge">{userRole}</span>
        </div> */}
        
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
            {assignableUsers.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
          {assignableUsers.length === 0 && (
            <p className="helper-text">No users available to assign tasks to</p>
          )}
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
        
        <button className="assign-btn" onClick={addTask} disabled={assignableUsers.length === 0}>
          <span className="btn-icon">+</span>
          Assign Task
        </button>
      </div>
    )
  }

  return (
    <div className="task-admin-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Task Management</h1>
          <p className="page-subtitle">
            {getCurrentUserRole() === "Techie" 
              ? "View and complete your assigned tasks" 
              : "Assign and manage tasks for your team"}
          </p>
          {/* <div className="user-info">
            <span className="user-name">Logged in as: {getCurrentUserName()}</span>
            <span className="user-role">({getCurrentUserRoleForDisplay()})</span>
          </div> */}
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
          {renderAssignmentSection()}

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
                        const creator = getUserById(task.createdBy)
                        const status = getStatus(task)
                        const canComplete = canModifyTask(task)
                        const canDelete = canDeleteTask(task)
                        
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
                                disabled={!canComplete || task.completed}
                                title={task.completed ? "Task completed (cannot be changed)" : canComplete ? "Mark as complete" : "You cannot modify this task"}
                              />
                              <div className="task-info">
                                <h4 className="task-title">{task.title}</h4>
                                <div className="task-details">
                                  <span className="detail-item">
                                    <span className="detail-icon">👤</span>
                                    Assigned to: {user?.name || "Unassigned"} ({user?.role})
                                  </span>
                                  <span className="detail-item">
                                    <span className="detail-icon">👨‍💼</span>
                                    Created by: {creator?.name || "Unknown"} ({creator?.role})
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
                              {/* {canDelete && (
                                <button 
                                  style={{padding: "5px", backgroundColor: "white", fontWeight: "bold", border: "0px"}}
                                  className="delete-btn"
                                  onClick={() => deleteTask(task)}
                                  title="Delete task"
                                >
                                  <Trash2 size={20} color="black" />
                                </button>
                              )} */}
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