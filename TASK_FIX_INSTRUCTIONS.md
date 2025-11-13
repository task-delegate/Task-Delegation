# Task Assignment Fix - Manual Instructions

## Problem
When an Admin assigns a task to a user, the task should immediately appear in that user's Dashboard. Currently, tasks may not be showing up for assigned users.

## Root Cause
The task object needs to have `assignee.uid` field properly set when saved to Firestore. The Dashboard filters tasks by: `task.assignee.uid === loggedInUser.uid`

## What has been fixed in code:
1. **Normalization on read** (already applied): Tasks are normalized when fetched to ensure `assignee.uid` is always present
2. **Next step**: Ensure tasks are saved with clean `assignee.uid` field

## Manual Fix Required

Replace lines 373-407 in `/index.html` (in the TaskForm handleSubmit function):

### OLD CODE (Lines 373-407):
```javascript
const fullDueDate = `${dateOnly}T${timeString}:00.000`;

const taskData = {
    title,
    description,
    assignee,
    dueDate: fullDueDate, // Use combined value (ISO string) for Firebase
    remindersEnabled,
    delegator: {
        uid: loggedInUser.uid,
        name: loggedInUser.name,
        email: loggedInUser.email
    },
    status: 'Pending',
    createdAt: new Date().toISOString(),
    completedAt: null,
    completionNote: null,
    remindersSent: {} // Used by Cloud Function to track sent reminders
};

// Step 1: Save the task to Firebase for the real-time app dashboard
await onAddTask(taskData);

// Step 2: Construct the pre-filled Google Form URL (for email trigger)
const params = new URLSearchParams();
params.append(formFieldMapping.title, taskData.title);
params.append(formFieldMapping.description, taskData.description);
params.append(formFieldMapping.assigneeName, taskData.assignee.name);
params.append(formFieldMapping.assigneeEmail, taskData.assignee.email);
```

### NEW CODE (with guaranteed assignee.uid):
```javascript
const fullDueDate = `${dateOnly}T${timeString}:00.000`;

// Ensure assignee always has uid field (CRITICAL for Dashboard filtering)
const cleanAssignee = {
    uid: assignee.uid || assigneeUid,  // fallback to selected uid
    name: assignee.name || '',
    email: assignee.email || ''
};

if (!cleanAssignee.uid) {
    setError('Selected assignee has no valid ID. Please refresh and try again.');
    setIsLoading(false);
    return;
}

const taskData = {
    title,
    description,
    assignee: cleanAssignee,
    dueDate: fullDueDate, // Use combined value (ISO string) for Firebase
    remindersEnabled,
    delegator: {
        uid: loggedInUser.uid,
        name: loggedInUser.name,
        email: loggedInUser.email
    },
    status: 'Pending',
    createdAt: new Date().toISOString(),
    completedAt: null,
    completionNote: null,
    remindersSent: {} // Used by Cloud Function to track sent reminders
};

// Step 1: Save the task to Firebase for the real-time app dashboard
await onAddTask(taskData);

// Step 2: Construct the pre-filled Google Form URL (for email trigger)
const params = new URLSearchParams();
params.append(formFieldMapping.title, taskData.title);
params.append(formFieldMapping.description, taskData.description);
params.append(formFieldMapping.assigneeName, cleanAssignee.name);
params.append(formFieldMapping.assigneeEmail, cleanAssignee.email);
```

## Testing After Fix
1. **Admin creates a task** and assigns it to a user
2. **User logs in** → Goes to Dashboard tab
3. **Task should appear immediately** in the "Tasks List" section
4. User can see:
   - Task title & description
   - "From: [Admin name]"
   - Due date/time
   - Can change status (Pending → In Progress → Completed)

## If tasks still don't show:
1. Open browser DevTools (F12) → Console
2. Check for warnings like: `"Task has no assignee uid: <docId>"`
3. Check Firestore security rules allow read access to tasks collection
4. Verify user's uid matches task.assignee.uid in a test document

