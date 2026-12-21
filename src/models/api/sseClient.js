/**
 * SSE client nhận thông báo thời gian thực từ máy chủ.
 */

import { API_BASE_URL, apiFetch } from './httpClient.js';

export async function subscribeNotifications(token, { onEvent, onOpen, onHeartbeat, onError, signal } = {}) {
    let reader = null;
    let onAbort = null;
    try {
        const headers = {
            Accept: 'text/event-stream',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        };
        const res = await apiFetch(`${API_BASE_URL}/public/notifications/stream`, {
            method: 'GET',
            headers,
            signal
        });
        if (!res.ok || !res.body) {
            const err = new Error(`HTTP ${res.status}`);
            err.status = res.status;
            if (!signal?.aborted && onError) onError(err);
            return;
        }
        if (signal?.aborted) return;
        if (onOpen) onOpen();

        reader = res.body.getReader();
        if (signal) {
            onAbort = () => {
                reader?.cancel().catch(() => {});
            };
            signal.addEventListener('abort', onAbort, { once: true });
        }

        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
            if (signal?.aborted) break;
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
            let sepIdx = buffer.indexOf('\n\n');
            while (sepIdx !== -1) {
                const rawEvent = buffer.slice(0, sepIdx);
                buffer = buffer.slice(sepIdx + 2);
                sepIdx = buffer.indexOf('\n\n');

                let eventName = 'message';
                let isCommentHeartbeat = false;
                const dataLines = [];
                rawEvent.split('\n').forEach(line => {
                    if (line.startsWith(':')) {
                        isCommentHeartbeat = true;
                    } else if (line.startsWith('event:')) {
                        eventName = line.slice(6).trim();
                    } else if (line.startsWith('data:')) {
                        dataLines.push(line.slice(5).trim());
                    }
                });

                if (isCommentHeartbeat || eventName === 'ping' || eventName === 'connected') {
                    onHeartbeat?.(isCommentHeartbeat ? 'comment' : eventName);
                    continue;
                }

                if (dataLines.length > 0) {
                    const rawData = dataLines.join('\n');
                    try {
                        const parsed = JSON.parse(rawData);
                        if (parsed && onEvent) {
                            onEvent(parsed);
                        }
                    } catch {
                        // Ignore non-JSON SSE chunks
                    }
                }
            }
        }

        if (!signal?.aborted && onError) {
            onError(new Error('SSE stream closed'));
        }
    } catch (err) {
        if (err?.name === 'AbortError' || signal?.aborted) {
            return;
        }
        if (onError) onError(err);
    } finally {
        if (signal && onAbort) {
            signal.removeEventListener('abort', onAbort);
        }
        if (reader) {
            try {
                await reader.cancel();
            } catch {
                // Ignore cancel error on closed stream
            }
            try {
                reader.releaseLock();
            } catch {
                // Ignore release error
            }
        }
    }
}
