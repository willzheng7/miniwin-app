import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Mail, Lock, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

type AuthView = 'login' | 'signup' | 'forgot';

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const AuthModal = ({ open, onOpenChange, onSuccess }: AuthModalProps) => {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setView('login');
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      resetForm();
    }
    onOpenChange(isOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (view === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast.error('邮箱或密码错误');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('登录成功！');
          resetForm();
          onOpenChange(false);
          onSuccess?.();
        }
      } else if (view === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
          },
        });
        if (error) {
          if (error.message.includes('already registered')) {
            toast.error('该邮箱已注册，请直接登录');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('注册成功！');
          resetForm();
          onOpenChange(false);
          onSuccess?.();
        }
      } else if (view === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error(error.message);
        } else {
          toast.success('重置链接已发送到你的邮箱，请查收！');
          setView('login');
        }
      }
    } catch (error) {
      toast.error('发生错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (view) {
      case 'login':
        return '登录账号';
      case 'signup':
        return '创建账号';
      case 'forgot':
        return '找回密码';
    }
  };

  const getDescription = () => {
    switch (view) {
      case 'login':
        return '登录后，你的任务和成就将安全保存在云端';
      case 'signup':
        return '创建账号，开始你的效率之旅';
      case 'forgot':
        return '请输入注册邮箱，我们会发送密码重置链接';
    }
  };

  const getButtonText = () => {
    if (loading) return '处理中...';
    switch (view) {
      case 'login':
        return '登录';
      case 'signup':
        return '注册';
      case 'forgot':
        return '发送重置链接';
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{getTitle()} 👋</DialogTitle>
          <DialogDescription>{getDescription()}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="modal-email" className="text-sm font-medium">
              邮箱
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="modal-email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 h-12 rounded-xl"
                required
              />
            </div>
          </div>

          {view !== 'forgot' && (
            <div className="space-y-2">
              <Label htmlFor="modal-password" className="text-sm font-medium">
                密码
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="modal-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-12 rounded-xl"
                  minLength={6}
                  required
                />
              </div>
            </div>
          )}

          {view === 'login' && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => setView('forgot')}
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                忘记密码？
              </button>
            </div>
          )}

          <Button
            type="submit"
            className="w-full h-12 rounded-xl text-base font-medium"
            disabled={loading}
          >
            {getButtonText()}
          </Button>
        </form>

        <div className="mt-4 text-center">
          {view === 'forgot' ? (
            <button
              type="button"
              onClick={() => setView('login')}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1 mx-auto"
            >
              <ArrowLeft className="w-4 h-4" />
              返回登录
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setView(view === 'login' ? 'signup' : 'login')}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {view === 'login' ? '还没有账号？' : '已有账号？'}
              <span className="text-primary font-medium ml-1">
                {view === 'login' ? '立即注册' : '立即登录'}
              </span>
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
