import { fetchEventSource } from '@microsoft/fetch-event-source';

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api/chat';

export function streamChatResponse({ userInput, sessionId, onMessage, onError, onDone }) {
  fetchEventSource(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      user_input: userInput,
      session_id: sessionId,
    }),
    
    // This is called for each message from the stream
    onmessage(event) {
      const data = JSON.parse(event.data);
      onMessage(data);
    },

    // This is called when the stream closes
    onclose() {
      onDone();
    },

    // This is called for any errors
    onerror(err) {
      onError(err);
      // It's important to throw the error to stop the retrying behavior
      throw err; 
    },
  });
}