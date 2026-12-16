import React, { useState } from 'react';
import { useStore, AppNotification, NotificationType } from '@/store';
import { Bell, BellDot, X, Check, Trash2, UserPlus, Brain, Calendar, Info, Gamepad2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { MARTHA_GAME_LINK, MARTHA_NOTIFICATION_ID } from './MarthaJourneyGame';

import { db, auth } from '@/lib/firebase';
import { doc, updateDoc, deleteDoc as deleteCloudDoc, writeBatch, collection, addDoc } from 'firebase/firestore';

interface NotificationCenterProps {
  onOpenSpecialGame?: () => void;
}

export function NotificationCenter({ onOpenSpecialGame }: NotificationCenterProps) {
  const { notifications, markNotificationAsRead, deleteNotification, deleteAllNotifications, followingIds, followUser, userProfile } = useStore();
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = async (id: string) => {
    markNotificationAsRead(id);
    if (id === MARTHA_NOTIFICATION_ID) return;
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error('Erro ao marcar notificação como lida no cloud:', err);
    }
  };

  const handleDelete = async (id: string) => {
    deleteNotification(id);
    if (id === MARTHA_NOTIFICATION_ID) return;
    try {
      await deleteCloudDoc(doc(db, 'notifications', id));
    } catch (err) {
      console.error('Erro ao excluir notificação no cloud:', err);
    }
  };

  const handleDeleteAll = async () => {
    const idsToDelete = notifications.map(n => n.id);
    if (idsToDelete.length === 0) return;
    
    deleteAllNotifications();
    const cloudIds = idsToDelete.filter(id => id !== MARTHA_NOTIFICATION_ID);
    if (cloudIds.length === 0) return;
    try {
      const batch = writeBatch(db);
      cloudIds.forEach(id => {
        batch.delete(doc(db, 'notifications', id));
      });
      await batch.commit();
    } catch (err) {
      console.error('Erro ao apagar todas as notificações no cloud:', err);
    }
  };

  const handleFollowBack = async (targetUid: string) => {
    followUser(targetUid);
    try {
      await addDoc(collection(db, 'notifications'), {
        toUid: targetUid,
        fromUid: auth.currentUser?.uid,
        type: 'follow',
        title: 'Novo seguidor!',
        message: `${userProfile.name} começou a seguir você.`,
        date: new Date().toISOString(),
        read: false
      });
    } catch (err) {
      console.error('Erro ao enviar notificação de follow:', err);
    }
  };

  const typeIcons: Record<NotificationType, React.ReactNode> = {
    follow: <UserPlus className="w-4 h-4 text-blue-400" />,
    flashcard: <Brain className="w-4 h-4 text-purple-400" />,
    calendar: <Calendar className="w-4 h-4 text-emerald-400" />,
    system: <Info className="w-4 h-4 text-amber-400" />
  };

  return (
    <div className="relative shrink-0">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-1.5 sm:p-2 hover:bg-zinc-900 rounded-xl transition-all group shrink-0 compact-btn"
        title="Notificações"
      >
        {unreadCount > 0 ? (
          <>
            <BellDot className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 animate-pulse" />
            <span className="absolute -top-1 -right-1 bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ring-2 ring-zinc-950">
              {unreadCount}
            </span>
          </>
        ) : (
          <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-zinc-500 group-hover:text-zinc-300" />
        )}
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" 
            onClick={() => setIsOpen(false)}
          />

          {/* Mobile: drawer fixo na parte inferior; Desktop: dropdown absoluto */}
          <div className={cn(
            "z-50 bg-zinc-900 border-zinc-800 overflow-hidden",
            // Mobile: ocupa a tela toda como bottom sheet
            "fixed bottom-0 left-0 right-0 rounded-t-2xl border-t border-x",
            "sm:absolute sm:bottom-auto sm:left-auto sm:right-0 sm:top-full sm:mt-3",
            "sm:w-96 sm:rounded-2xl sm:border sm:shadow-2xl",
            "animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
          )}>
            {/* Handle visual para mobile */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-zinc-700" />
            </div>

            <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex items-center gap-4">
                <h3 className="font-bold text-zinc-100 flex items-center gap-2">
                  Notificações
                </h3>
                {notifications.length > 0 && (
                  <button 
                    onClick={handleDeleteAll}
                    className="text-[10px] font-bold text-red-400/70 hover:text-red-400 transition-colors uppercase tracking-wider"
                  >
                    Apagar Tudo
                  </button>
                )}
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Altura máxima adaptada: 70vh em mobile, 400px em desktop */}
            <div className="max-h-[70vh] sm:max-h-[400px] overflow-y-auto custom-scrollbar">
              {notifications.length > 0 ? (
                notifications.map((notification) => {
                  const isSpecialGame = notification.link === MARTHA_GAME_LINK;
                  const handleOpenGame = () => {
                    if (!notification.read) {
                      handleMarkAsRead(notification.id);
                    }
                    setIsOpen(false);
                    onOpenSpecialGame?.();
                  };

                  return (
                  <div 
                    key={notification.id}
                    onClick={isSpecialGame ? handleOpenGame : undefined}
                    className={cn(
                      "p-4 border-b border-zinc-800/50 flex gap-3 group transition-colors",
                      isSpecialGame
                        ? "bg-gradient-to-r from-emerald-500/10 via-amber-500/10 to-blue-500/10 hover:from-emerald-500/15 hover:to-blue-500/15 cursor-pointer"
                        : !notification.read ? "bg-emerald-500/[0.03]" : "hover:bg-zinc-800/30"
                    )}
                  >
                    <div className={cn(
                      "shrink-0 w-8 h-8 rounded-lg flex items-center justify-center",
                      isSpecialGame && "bg-gradient-to-br from-emerald-500/20 to-amber-500/20 border border-amber-500/30",
                      !isSpecialGame && notification.type === 'follow' && "bg-blue-500/10",
                      !isSpecialGame && notification.type === 'flashcard' && "bg-purple-500/10",
                      !isSpecialGame && notification.type === 'calendar' && "bg-emerald-500/10",
                      !isSpecialGame && notification.type === 'system' && "bg-amber-500/10",
                    )}>
                      {isSpecialGame ? <Gamepad2 className="w-4 h-4 text-amber-400" /> : typeIcons[notification.type]}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <p className={cn(
                          "text-sm font-semibold truncate",
                          isSpecialGame ? "text-amber-300" : !notification.read ? "text-zinc-100" : "text-zinc-400"
                        )}>
                          {notification.title}
                        </p>
                        <span className="text-[10px] text-zinc-600 shrink-0 mt-1">
                          {format(parseISO(notification.date), "dd MMM HH:mm", { locale: ptBR })}
                        </span>
                      </div>
                      <p className={cn(
                        "text-xs mt-0.5 leading-relaxed",
                        isSpecialGame ? "text-zinc-300" : "text-zinc-500"
                      )}>
                        {notification.message}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-3 mt-3" onClick={(e) => e.stopPropagation()}>
                        {isSpecialGame && (
                          <button
                            onClick={handleOpenGame}
                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-400 hover:to-blue-500 text-white text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" /> Abrir Mensagem
                          </button>
                        )}
                        {!notification.read && !isSpecialGame && (
                          <button 
                            onClick={() => handleMarkAsRead(notification.id)}
                            className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                          >
                            <Check className="w-3 h-3" /> MARCAR COMO LIDA
                          </button>
                        )}
                        {notification.type === 'follow' && notification.fromUid && (
                          followingIds.includes(notification.fromUid) ? (
                            <span className="text-[10px] font-bold text-zinc-500 flex items-center gap-1">
                              <Check className="w-3 h-3" /> SEGUINDO
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleFollowBack(notification.fromUid!)}
                              className="text-[10px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
                            >
                              <UserPlus className="w-3 h-3" /> SEGUIR DE VOLTA
                            </button>
                          )
                        )}
                        <button 
                          onClick={() => handleDelete(notification.id)}
                          className="text-[10px] font-bold text-zinc-600 hover:text-red-400 flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" /> EXCLUIR
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })
              ) : (
                <div className="p-12 text-center">
                  <Bell className="w-12 h-12 text-zinc-800 mx-auto mb-3" />
                  <p className="text-zinc-600 text-sm font-medium">Tudo limpo por aqui!</p>
                  <p className="text-zinc-700 text-xs mt-1">Você não tem notificações no momento.</p>
                </div>
              )}
            </div>
            
            {/* Rodapé com safe area para dispositivos com home indicator */}
            {notifications.length > 0 && (
              <div className="p-3 pb-safe bg-zinc-900 border-t border-zinc-800 text-center" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
                <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                  Notificações sincronizadas com a nuvem
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
