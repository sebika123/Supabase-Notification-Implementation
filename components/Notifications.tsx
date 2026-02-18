"use client";
import { useEffect, useState } from "react";
import { Badge, IconButton } from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import { supabaseBrowserClient } from "@/services/supabase";

export default function Notifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Initial fetch
    const fetchNotifications = async () => {
      const { data } = await supabaseBrowserClient
        .from("user_notifications")
        .select("*")
        .order("created_at", { ascending: false });
      setNotifications(data || []);
      setUnreadCount((data || []).filter((n) => !n.is_read).length);
    };

    fetchNotifications();

    // Realtime subscription
    const channel = supabaseBrowserClient
      .channel("tasks_notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_notifications" },
        (payload) => {
          setNotifications((prev) => {
            let updated;
            if (payload.eventType === "INSERT") {
              updated = [payload.new, ...prev];
            } else if (payload.eventType === "UPDATE") {
              updated = prev.map((n) =>
                n.id === payload.new.id ? payload.new : n
              );
            } else {
              updated = prev;
            }

            // Recalculate unread count
            setUnreadCount(updated.filter((n) => !n.is_read).length);

            return updated;
          });
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
      // supabaseBrowserClient.removeChannel(channel);
    };
  }, []);

  return (
    <IconButton>
      <Badge badgeContent={unreadCount} color="error">
        <NotificationsNoneIcon />
      </Badge>
    </IconButton>
  );
}
