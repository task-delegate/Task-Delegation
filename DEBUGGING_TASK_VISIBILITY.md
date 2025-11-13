# Task Visibility Debugging Guide

## Problem
Admin assigns task to user, but user can't see the task in their Dashboard Task List.

## How to Debug

### Step 1: Open Browser Console
1. Press **F12** to open Developer Tools
2. Go to **Console** tab
3. Keep this open while testing

### Step 2: Admin Creates Task
1. Log in as **Admin**
2. Go to **Dashboard** tab
3. Fill in the "Task Delegator" form:
   - **Title**: "Test Task Nov 13"
   - **Description**: "Testing task visibility"
   - **Assign to**: Select a **regular user** (e.g., "Tushar")
   - **Date**: Any date
   - **Time**: Any time
   - Click **"Create Task"**

4. **Watch Browser Console** for these logs:
   ```
   ✅ Expected: Task saved (onAddTask called)
   📋 Task loaded: { id: "xxx", title: "Test Task Nov 13", assignee: {uid: "user_id_here", ...} }
   👨‍💼 Admin view - showing all tasks: 5 tasks
   ```

### Step 3: User Logs In
1. **Log out** from Admin account
2. Log in as the **assigned user** (e.g., "Tushar")
3. Go to **Dashboard** tab
4. **Watch Browser Console** for these logs:

#### ✅ GOOD (Task Should Appear)
```
📋 Task loaded: { 
    id: "doc123", 
    title: "Test Task Nov 13", 
    assignee: { uid: "tushar_uid", name: "Tushar", email: "tushar@..." },
    loggedInUserUid: "tushar_uid",
    matches: true    ← KEY! This means MATCH FOUND
}

👤 User view filtering - Logged in user uid: tushar_uid
   Total tasks available: 5
   Tasks matching user: 1    ← Task COUNT increased
   Filtered tasks: [
     { id: "doc123", title: "Test Task Nov 13", assigneeUid: "tushar_uid" }
   ]
```

#### ❌ PROBLEM (Task Won't Appear)
If you see:
```
📋 Task loaded: { 
    id: "doc123", 
    title: "Test Task Nov 13", 
    assignee: { uid: null, name: "Tushar", email: "tushar@..." },   ← uid is NULL!
    loggedInUserUid: "tushar_uid",
    matches: false
}

⚠️ Task has no assignee uid: doc123 Data: {...}

👤 User view filtering - Logged in user uid: tushar_uid
   Total tasks available: 5
   Tasks matching user: 0    ← Task COUNT is ZERO = NO TASKS SHOWN
```

**This means: `assignee.uid` is missing or not matching**

---

## Common Issues & Solutions

### Issue 1: Assignee UID is NULL
**Symptom:** Console shows `uid: null`

**Cause:** Old tasks created before the fix don't have `assignee.uid` field

**Solution:** 
- Delete old test tasks from Firestore manually
- Create NEW tasks using the fixed form
- Verify new tasks have `assignee: {uid: "...", name: "...", email: "..."}`

### Issue 2: UID Doesn't Match
**Symptom:** 
```
assigneeUid: "user123"
loggedInUserUid: "user456"
matches: false
```

**Cause:** Task was assigned to the wrong user

**Solution:** Check Firestore console - task document shows `assignee.uid` = "user123". Make sure you're logging in as the correct user.

### Issue 3: Task Not Appearing But Console Shows Match
**Symptom:** Console shows `matches: true` and `Tasks matching user: 1`, but task doesn't appear on page

**Cause:** UI rendering issue or browser cache

**Solution:**
1. Hard refresh: **Ctrl+Shift+R** (or Cmd+Shift+R on Mac)
2. Clear browser cache
3. Close and reopen the app

---

## Testing Checklist

### ✅ For New Tasks (Created After Fix)
When admin creates NEW task:
- [ ] Console shows task with `uid` field populated (**not null**)
- [ ] Console shows `matches: true` when user logs in
- [ ] Task appears in user's task list in Dashboard

### ✅ For Old Tasks (Created Before Fix)
- [ ] Check Firestore: Does old task document have `assignee.uid`?
- [ ] If NO: Delete it and create a new one
- [ ] If YES: Check if user uid matches

---

## What To Check in Firestore Console

**Path:** Firestore → `tasks` collection → Click any task document

**Look for this structure:**
```
assignee (object)
  ├─ uid: "actual_user_id_here"      ← Must have this!
  ├─ name: "User Name"
  └─ email: "user@example.com"
```

**NOT like this:**
```
assignee (object)
  ├─ name: "User Name"
  └─ email: "user@example.com"
  
⚠️ uid field is MISSING!
```

---

## Quick Test Script

Run this in browser console after creating a task:

```javascript
// Check all tasks
console.table(window.loggedInUser);  // See logged in user uid

// Check Firebase collection
db.collection('tasks').get().then(snapshot => {
  snapshot.docs.forEach(doc => {
    console.log('Task:', {
      id: doc.id,
      title: doc.data().title,
      assigneeUid: doc.data().assignee?.uid,
      delegatorUid: doc.data().delegator?.uid
    });
  });
});
```

---

## Still Not Working?

1. Open browser console (F12)
2. Scroll up to see **all** logs
3. Take a screenshot of the logs
4. Check:
   - Does new task have `assignee.uid` in console log? (Not null?)
   - Does `matches: true` appear?
   - What's the `Tasks matching user: X` count?
4. Look in Firestore to verify the saved task has the correct data

---

