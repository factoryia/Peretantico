"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion } from "framer-motion";
import { Edit, Trash2, Mail, Calendar, Key } from "lucide-react";
import type { AuthUser } from "../types";
import { UserRoleBadge } from "./user-role-badge";

interface UserCardProps {
  user: AuthUser;
  onEdit: (user: AuthUser) => void;
  onDelete: (user: AuthUser) => void;
  onChangePassword: (user: AuthUser) => void;
  index?: number;
}

export function UserCard({
  user,
  onEdit,
  onDelete,
  onChangePassword,
  index = 0,
}: UserCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.25,
        delay: Math.min(index * 0.05, 0.4),
        ease: "easeOut",
      }}
      className="h-full"
    >
      <Card className="group relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 h-full flex flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-32 h-32 bg-sky-100/60 rounded-full blur-3xl group-hover:bg-sky-200/60 transition-colors"
        />

        <CardHeader className="pb-3 relative">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3.5">
              <Avatar className="h-12 w-12 ring-1 ring-sky-200">
                <AvatarImage src={user.image} alt={user.name} />
                <AvatarFallback className="bg-gradient-to-br from-sky-50 to-sky-100 text-sky-700 font-semibold text-sm">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-base text-slate-900 group-hover:text-sky-700 transition-colors line-clamp-1">
                  {user.name}
                </h3>
                <div className="mt-1">
                  <UserRoleBadge role={user.role} />
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 relative flex-1 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="rounded-xl surface-panel p-3 space-y-2">
              <div className="flex items-center text-xs text-slate-700">
                <div className="p-1.5 bg-sky-50 border border-sky-200/70 rounded-lg mr-2.5 text-sky-700">
                  <Mail className="h-3.5 w-3.5" />
                </div>
                <span className="truncate flex-1 font-medium">
                  {user.email}
                </span>
              </div>
            </div>

            <div className="flex items-center text-[11px] font-medium text-slate-500">
              <Calendar className="mr-1.5 h-3.5 w-3.5" />
              Creado: {formatDate(user.createdAt)}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              className="flex-1 h-9 text-xs font-semibold"
              onClick={() => onEdit(user)}
            >
              <Edit className="mr-1.5 h-3.5 w-3.5" />
              Editar
            </Button>
            <Button
              variant="outline"
              className="h-9 w-9 p-0 hover:text-sky-700 hover:border-sky-300 hover:bg-sky-50"
              title="Cambiar Contraseña"
              onClick={() => onChangePassword(user)}
            >
              <Key className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              className="h-9 w-9 p-0 hover:text-rose-700 hover:border-rose-300 hover:bg-rose-50"
              onClick={() => onDelete(user)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
