import { Route, Router, Switch } from "wouter";
import { useEffect } from "react";
import BlockList from "./components/BlockList";
import TextBlankEditor from "./components/TextBlankEditor";
import ClozePractice from "./components/ClozePractice";
import { initializeSampleData } from "./lib/sampleData";

function App() {
  // 初始化示例数据
  useEffect(() => {
    initializeSampleData();
  }, []);

  return (
    <Router base="/">
      <Switch>
        <Route path="/">
          <BlockList />
        </Route>
        <Route path="/edit">
          <TextBlankEditor />
        </Route>
        <Route path="/edit/:id">
          <TextBlankEditor />
        </Route>
        <Route path="/practice/:id">
          <ClozePractice />
        </Route>
        <Route path="/practice/flashcard">
          {/* 闪卡练习页面，稍后实现 */}
          <div className="flex h-screen items-center justify-center text-muted-foreground">
            Flashcard Practice Mode (Coming Soon)
          </div>
        </Route>
        <Route path="/practice/spelling">
          {/* 拼写练习页面，稍后实现 */}
          <div className="flex h-screen items-center justify-center text-muted-foreground">
            Spelling Practice Mode (Coming Soon)
          </div>
        </Route>
        <Route>
          <div className="flex h-screen items-center justify-center">
            <div className="text-center">
              <h1 className="mb-2 text-2xl font-bold">404</h1>
              <p className="text-muted-foreground">页面不存在</p>
            </div>
          </div>
        </Route>
      </Switch>
    </Router>
  );
}

export default App;