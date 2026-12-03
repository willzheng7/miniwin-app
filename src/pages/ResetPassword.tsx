import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Target, Lock, Sparkles, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Confetti } from '@/components/Confetti';
import { useSoundContext } from '@/contexts/SoundContext';

const ResetPassword = () => {
  const navigate = useNavigate();
  const { play } = useSoundContext();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Check if we have a valid session from the reset link
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // User came from password reset link, they can now reset their password
        console.log('Password recovery mode activated');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast.error('两次输入的密码不一致');
      return;
    }

    if (password.length < 6) {
      toast.error('密码至少需要6个字符');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      
      if (error) {
        if (error.message.includes('session')) {
          toast.error('重置链接已过期，请重新申请');
        } else {
          toast.error(error.message);
        }
      } else {
        setSuccess(true);
        setShowConfetti(true);
        play('task-complete');
        
        toast(
          <div className="flex items-center gap-2">
            <span className="text-xl">🎉</span>
            <span className="font-medium">太棒了！密码已重置成功！</span>
          </div>,
          {
            duration: 3000,
            position: 'bottom-center',
          }
        );

        // Redirect to home after 3 seconds
        setTimeout(() => {
          navigate('/');
        }, 3000);
      }
    } catch (error) {
      toast.error('发生错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen warm-gradient flex flex-col items-center justify-center p-4">
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />
      
      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center soft-shadow-lg">
          <Target className="w-7 h-7 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            MiniWin
            <Sparkles className="w-5 h-5 text-primary animate-glow" />
          </h1>
          <p className="text-sm text-muted-foreground">每一小步，都是胜利</p>
        </div>
      </div>

      {/* Reset Password Card */}
      <div className="w-full max-w-md bg-card rounded-3xl soft-shadow-lg p-8 border border-border">
        {success ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/20 flex items-center justify-center">
              <Check className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              密码重置成功！ 🎉
            </h2>
            <p className="text-muted-foreground">
              正在跳转到首页...
            </p>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold text-foreground text-center mb-2">
              设置新密码 🔒
            </h2>
            <p className="text-sm text-muted-foreground text-center mb-6">
              请输入你的新密码
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  新密码
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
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

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium">
                  确认新密码
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 h-12 rounded-xl"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 rounded-xl text-base font-medium mt-6"
                disabled={loading}
              >
                {loading ? '处理中...' : '重置密码'}
              </Button>
            </form>
          </>
        )}
      </div>

      {/* Footer */}
      <p className="mt-8 text-sm text-muted-foreground text-center max-w-xs">
        重置密码后，你可以继续使用 MiniWin ☁️
      </p>
    </div>
  );
};

export default ResetPassword;
