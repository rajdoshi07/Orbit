import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp, Users, Shield, Zap } from "lucide-react";
import { Link } from "react-router-dom";

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6 animate-in fade-in slide-in-from-top-4 duration-700">
            <Shield className="h-4 w-4" />
            <span className="text-sm font-medium">Secure & Private Family Finance</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-primary bg-clip-text text-transparent animate-in fade-in slide-in-from-top-6 duration-700 delay-100">
            Family Finance,
            <br />
            Simplified Together
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto animate-in fade-in slide-in-from-top-8 duration-700 delay-200">
            Track expenses, manage budgets, and achieve financial goals as a family. 
            Real-time sync, beautiful insights, complete privacy.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-in fade-in slide-in-from-top-10 duration-700 delay-300">
            <Button size="lg" className="text-lg gap-2 shadow-glow" asChild>
              <Link to="/auth">
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="text-lg">
              View Demo
            </Button>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid md:grid-cols-3 gap-6 mt-20 max-w-5xl mx-auto">
          <div className="group p-6 rounded-2xl bg-card border shadow-soft hover:shadow-medium transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-gradient-success flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Users className="h-6 w-6 text-success-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Family Groups</h3>
            <p className="text-muted-foreground">
              Create multiple family groups and invite members via email. Everyone stays in sync.
            </p>
          </div>

          <div className="group p-6 rounded-2xl bg-card border shadow-soft hover:shadow-medium transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-6 w-6 text-primary-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Smart Insights</h3>
            <p className="text-muted-foreground">
              Beautiful charts and analytics show spending patterns, trends, and budget health.
            </p>
          </div>

          <div className="group p-6 rounded-2xl bg-card border shadow-soft hover:shadow-medium transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-gradient-warning flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Zap className="h-6 w-6 text-warning-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Auto Recurring</h3>
            <p className="text-muted-foreground">
              Set up recurring expenses and income. Never miss a subscription or paycheck entry.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
