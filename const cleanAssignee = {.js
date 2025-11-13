const cleanAssignee = {
    uid: assignee.uid || assigneeUid,  // ← Guaranteed uid
    name: assignee.name || '',
    email: assignee.email || ''
};
if (!cleanAssignee.uid) {
    setError('Selected assignee has no valid ID...');
    return;  // ← Don't save if uid missing
}

📋 Task loaded: { assignee: { uid: "..." }, matches: true }
👤 User view filtering: Tasks matching user: 1