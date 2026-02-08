import { useQuery, useMutation } from "@tanstack/react-query";
import { api, buildUrl, type User } from "@shared/routes";

// Get all users for the sidebar list
export function useUsers() {
  const token = localStorage.getItem("token");
  return useQuery({
    queryKey: [api.users.list.path, token],
    queryFn: async () => {
      const res = await fetch(api.users.list.path, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch users");
      return api.users.list.responses[200].parse(await res.json());
    },
    enabled: !!token,
  });
}

// Get message history with a specific friend
export function useMessages(friendId: number) {
  const token = localStorage.getItem("token");
  return useQuery({
    queryKey: [api.messages.history.path.replace(':friendId', String(friendId)), token],
    queryFn: async () => {
      if (!friendId) return [];
      const url = buildUrl(api.messages.history.path, { friendId });
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch messages");
      return api.messages.history.responses[200].parse(await res.json());
    },
    enabled: !!token && !!friendId,
  });
}

// Upload image
export function useUploadImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);

      const token = localStorage.getItem("token");
      const res = await fetch(api.upload.image.path, {
        method: api.upload.image.method,
        body: formData,
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error("Upload failed");
      return api.upload.image.responses[200].parse(await res.json());
    }
  });
}
