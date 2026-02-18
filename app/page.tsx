"use client";
import { useEffect, useState } from "react";

import { Box, Button, TextField } from "@mui/material";
import { supabaseBrowserClient } from "@/services/supabase";
import Notifications from "@/components/Notifications";

export default function Home() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");

  const fetchTasks = async () => {
    const { data } = await supabaseBrowserClient
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });
    setTasks(data || []);
  };

  useEffect(() => {
    fetchTasks();

    const channel = supabaseBrowserClient.channel("tasks_changes");

    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "tasks" },
      () => {
        fetchTasks();
      }
    );

    channel.subscribe();

    return () => {
      supabaseBrowserClient.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const channel = supabaseBrowserClient.channel("tasks_notifications");

    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "user_notifications" },
      (payload) => {
        console.log("Realtime payload:", payload);
      }
    );

    channel.subscribe((status) => console.log("Channel status:", status));

    return () => {
      supabaseBrowserClient.removeChannel(channel);
    };
  }, []);

  const addTask = async () => {
    await supabaseBrowserClient
      .from("tasks")
      .insert({ title, description: desc });
    setTitle("");
    setDesc("");
  };

  return (
    <Box sx={{ p: 4 }}>
      <Notifications />
      <h1>Tasks</h1>

      <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
        <TextField
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <TextField
          label="Description"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />
        <Button variant="contained" onClick={addTask}>
          Add Task
        </Button>
      </Box>

      <ul>
        {tasks.map((t) => (
          <li key={t.id}>
            {t.title} - {t.description} - {t.status}
          </li>
        ))}
      </ul>
    </Box>
  );
}
