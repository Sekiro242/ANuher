import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { type Message } from '@shared/schema';
import { useAuth } from './use-auth';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@shared/routes';

export function useSocket() {
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Record<number, boolean>>({});
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const token = localStorage.getItem('token');

    socketRef.current = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current.on('connect', () => {
      setIsConnected(true);
      if (user.id) {
        socketRef.current?.emit('join_room', { userId: user.id });
      }
    });

    socketRef.current.on('disconnect', () => {
      setIsConnected(false);
    });

    socketRef.current.on('receive_message', (message: Message) => {
      const friendId = message.senderId === user.id ? message.receiverId : message.senderId;
      const token = localStorage.getItem('token');
      const queryKey = [api.messages.history.path.replace(':friendId', String(friendId)), token];

      queryClient.setQueryData<Message[]>(queryKey, (oldData) => {
        if (!oldData) return [message];
        if (oldData.some(m => m.id === message.id)) return oldData;
        return [...oldData, message];
      });

      // Invalidate users list to refresh sorting
      queryClient.invalidateQueries({ queryKey: [api.users.list.path, token] });
    });

    socketRef.current.on('typing_status', (data: { senderId: number, isTyping: boolean }) => {
      setTypingUsers(prev => ({
        ...prev,
        [data.senderId]: data.isTyping
      }));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [user, queryClient]);

  const sendMessage = (receiverId: number, content?: string, imageUrl?: string, replyToId?: number) => {
    if (!socketRef.current) return;
    socketRef.current.emit('send_message', { receiverId, content, imageUrl, replyToId });
  };

  const sendTypingStatus = (receiverId: number, isTyping: boolean) => {
    if (!socketRef.current) return;
    socketRef.current.emit(isTyping ? 'typing_start' : 'typing_stop', { receiverId });
  };

  return { socket: socketRef.current, isConnected, sendMessage, sendTypingStatus, typingUsers };
}
