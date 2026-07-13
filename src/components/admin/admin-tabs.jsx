"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatsCards } from "@/components/admin/stats-cards";
import { UsersTable } from "@/components/admin/users-table";
import { TimelinesTable } from "@/components/admin/timelines-table";
import { SecurityLogTable } from "@/components/admin/security-log-table";
import styles from "@/components/admin/admin-tabs.module.scss";

export function AdminTabs() {
  return (
    <Tabs defaultValue="overview" className={styles.tabs}>
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="users">Users</TabsTrigger>
        <TabsTrigger value="timelines">Timelines</TabsTrigger>
        <TabsTrigger value="security">Security log</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <StatsCards />
      </TabsContent>
      <TabsContent value="users">
        <UsersTable />
      </TabsContent>
      <TabsContent value="timelines">
        <TimelinesTable />
      </TabsContent>
      <TabsContent value="security">
        <SecurityLogTable />
      </TabsContent>
    </Tabs>
  );
}
