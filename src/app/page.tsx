'use client';

import { useState, useEffect } from 'react';
import { ThemeProvider } from 'next-themes';
import { Header } from '@/components/layout/Header';
import { StatusBar } from '@/components/layout/StatusBar';
import { MobileNav, MobileTab } from '@/components/layout/MobileNav';
import { ChatPanel } from '@/components/chat/ChatPanel';
import { FloorPlanEditor } from '@/components/editor/FloorPlanEditor';
import { ThreeDViewer } from '@/components/viewer/ThreeDViewer';
import { PropertiesPanel } from '@/components/panels/PropertiesPanel';
import { CompliancePanel } from '@/components/panels/CompliancePanel';
import { CostPanel } from '@/components/panels/CostPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import {
  PenLine,
  Box,
  Settings2,
  ShieldCheck,
  DollarSign,
  PanelRightOpen,
  PanelRightClose,
  MessageSquare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFloorPlanStore } from '@/store/floorPlanStore';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return isMobile;
}

function useIsTablet() {
  const [isTablet, setIsTablet] = useState(false);
  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      setIsTablet(w >= 768 && w < 1024);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return isTablet;
}

/* ─── Mobile Layout ─── */
function MobileLayout() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('2d');
  const [infoSubTab, setInfoSubTab] = useState('properties');

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <div className="flex-1 min-h-0 relative">
        {/* Chat */}
        <div className={`absolute inset-0 ${mobileTab === 'chat' ? 'z-10' : 'pointer-events-none opacity-0 z-0'}`}>
          <ChatPanel />
        </div>

        {/* 2D Editor */}
        <div className={`absolute inset-0 ${mobileTab === '2d' ? 'z-10' : 'pointer-events-none opacity-0 z-0'}`}>
          <FloorPlanEditor />
        </div>

        {/* 3D Viewer */}
        <div className={`absolute inset-0 ${mobileTab === '3d' ? 'z-10' : 'pointer-events-none opacity-0 z-0'}`}>
          <ThreeDViewer />
        </div>

        {/* Info Panel */}
        <div className={`absolute inset-0 ${mobileTab === 'info' ? 'z-10' : 'pointer-events-none opacity-0 z-0'}`}>
          <Tabs
            value={infoSubTab}
            onValueChange={setInfoSubTab}
            className="flex flex-col h-full"
          >
            <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-background/80 h-9 px-2">
              <TabsTrigger
                value="properties"
                className="text-xs gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
              >
                <Settings2 size={12} />
                Properties
              </TabsTrigger>
              <TabsTrigger
                value="compliance"
                className="text-xs gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
              >
                <ShieldCheck size={12} />
                Compliance
              </TabsTrigger>
              <TabsTrigger
                value="cost"
                className="text-xs gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
              >
                <DollarSign size={12} />
                Cost
              </TabsTrigger>
            </TabsList>
            <TabsContent value="properties" className="flex-1 m-0 overflow-y-auto">
              <PropertiesPanel />
            </TabsContent>
            <TabsContent value="compliance" className="flex-1 m-0 overflow-y-auto">
              <CompliancePanel />
            </TabsContent>
            <TabsContent value="cost" className="flex-1 m-0 overflow-y-auto">
              <CostPanel />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <MobileNav activeTab={mobileTab} onTabChange={setMobileTab} />
    </div>
  );
}

/* ─── Tablet Layout ─── */
function TabletLayout() {
  const [centerTab, setCenterTab] = useState('2d');
  const [showChat, setShowChat] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <div className="flex-1 min-h-0 flex">
        {/* Chat sidebar overlay */}
        {showChat && (
          <div className="absolute inset-0 z-30 flex">
            <div className="w-[320px] max-w-[80vw] border-r border-border/50 bg-background shadow-xl">
              <ChatPanel />
            </div>
            <div
              className="flex-1 bg-black/40 backdrop-blur-sm"
              onClick={() => setShowChat(false)}
            />
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <Tabs
            value={centerTab}
            onValueChange={setCenterTab}
            className="flex flex-col h-full"
          >
            <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-background/80 h-9 px-2 gap-0">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[11px] gap-1 px-2 mr-1"
                onClick={() => setShowChat(!showChat)}
              >
                <MessageSquare size={12} />
                Chat
              </Button>
              <div className="h-4 w-px bg-border/50 mx-1" />
              <TabsTrigger
                value="2d"
                className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
              >
                <PenLine size={12} />
                2D Editor
              </TabsTrigger>
              <TabsTrigger
                value="3d"
                className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
              >
                <Box size={12} />
                3D View
              </TabsTrigger>
              <TabsTrigger
                value="info"
                className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
              >
                <Settings2 size={12} />
                Info
              </TabsTrigger>
            </TabsList>
            <TabsContent value="2d" className="flex-1 m-0 min-h-0">
              <FloorPlanEditor />
            </TabsContent>
            <TabsContent value="3d" className="flex-1 m-0 min-h-0">
              <ThreeDViewer />
            </TabsContent>
            <TabsContent value="info" className="flex-1 m-0 overflow-y-auto">
              <InfoPanel />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <StatusBar />
    </div>
  );
}

/* ─── Desktop Layout ─── */
function DesktopLayout() {
  const [centerTab, setCenterTab] = useState('2d');
  const [rightTab, setRightTab] = useState('properties');
  const [rightCollapsed, setRightCollapsed] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <div className="flex-1 min-h-0">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* Left: Chat Panel */}
          <ResizablePanel defaultSize={22} minSize={16} maxSize={35}>
            <ChatPanel />
          </ResizablePanel>

          <ResizableHandle withHandle className="bg-border/30" />

          {/* Center: Editor / 3D Viewer */}
          <ResizablePanel defaultSize={rightCollapsed ? 60 : 48} minSize={30}>
            <Tabs
              value={centerTab}
              onValueChange={setCenterTab}
              className="flex flex-col h-full"
            >
              <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-background/80 h-8 px-2">
                <TabsTrigger
                  value="2d"
                  className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
                >
                  <PenLine size={12} />
                  2D Editor
                </TabsTrigger>
                <TabsTrigger
                  value="3d"
                  className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
                >
                  <Box size={12} />
                  3D View
                </TabsTrigger>
                <div className="flex-1" />
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 mr-1"
                  onClick={() => setRightCollapsed(!rightCollapsed)}
                  title={rightCollapsed ? 'Show Info Panel' : 'Hide Info Panel'}
                >
                  {rightCollapsed ? <PanelRightOpen size={13} /> : <PanelRightClose size={13} />}
                </Button>
              </TabsList>
              <TabsContent value="2d" className="flex-1 m-0 min-h-0">
                <FloorPlanEditor />
              </TabsContent>
              <TabsContent value="3d" className="flex-1 m-0 min-h-0">
                <ThreeDViewer />
              </TabsContent>
            </Tabs>
          </ResizablePanel>

          {/* Right: Properties / Compliance / Cost */}
          {!rightCollapsed && (
            <>
              <ResizableHandle withHandle className="bg-border/30" />
              <ResizablePanel defaultSize={30} minSize={18} maxSize={40}>
                <Tabs
                  value={rightTab}
                  onValueChange={setRightTab}
                  className="flex flex-col h-full"
                >
                  <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-background/80 h-8 px-2">
                    <TabsTrigger
                      value="properties"
                      className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
                    >
                      <Settings2 size={12} />
                      Properties
                    </TabsTrigger>
                    <TabsTrigger
                      value="compliance"
                      className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
                    >
                      <ShieldCheck size={12} />
                      Compliance
                    </TabsTrigger>
                    <TabsTrigger
                      value="cost"
                      className="text-[11px] gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
                    >
                      <DollarSign size={12} />
                      Cost
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="properties" className="flex-1 m-0 overflow-y-auto">
                    <PropertiesPanel />
                  </TabsContent>
                  <TabsContent value="compliance" className="flex-1 m-0 overflow-y-auto">
                    <CompliancePanel />
                  </TabsContent>
                  <TabsContent value="cost" className="flex-1 m-0 overflow-y-auto">
                    <CostPanel />
                  </TabsContent>
                </Tabs>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>
      <StatusBar />
    </div>
  );
}

/* ─── Info Panel (for Tablet) ─── */
function InfoPanel() {
  const [tab, setTab] = useState('properties');
  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col h-full">
      <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-background/80 h-9 px-3">
        <TabsTrigger
          value="properties"
          className="text-xs gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
        >
          <Settings2 size={13} />
          Properties
        </TabsTrigger>
        <TabsTrigger
          value="compliance"
          className="text-xs gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
        >
          <ShieldCheck size={13} />
          Compliance
        </TabsTrigger>
        <TabsTrigger
          value="cost"
          className="text-xs gap-1 data-[state=active]:bg-teal-600/10 data-[state=active]:text-teal-400"
        >
          <DollarSign size={13} />
          Cost
        </TabsTrigger>
      </TabsList>
      <TabsContent value="properties" className="flex-1 m-0 overflow-y-auto">
        <PropertiesPanel />
      </TabsContent>
      <TabsContent value="compliance" className="flex-1 m-0 overflow-y-auto">
        <CompliancePanel />
      </TabsContent>
      <TabsContent value="cost" className="flex-1 m-0 overflow-y-auto">
        <CostPanel />
      </TabsContent>
    </Tabs>
  );
}

/* ─── App Content with Responsive Routing ─── */
function AppContent() {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();

  if (isMobile) return <MobileLayout />;
  if (isTablet) return <TabletLayout />;
  return <DesktopLayout />;
}

export default function Home() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <AppContent />
    </ThemeProvider>
  );
}
