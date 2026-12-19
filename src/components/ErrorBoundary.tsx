import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'حدث خطأ غير متوقع أثناء عرض الصفحة.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'حدث خطأ غير متوقع أثناء تحميل البيانات. يرجى إعادة تحديث الصفحة.';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendlyMessage =
          'تم تجاوز الحصة اليومية لقاعدة البيانات السحابية. سيتم إعادة تعيين الحصة تلقائيًا في اليوم التالي.';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendlyMessage = 'لا تتوفر صلاحية كافية لتنفيذ هذا الإجراء.';
      }

      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-2">تعذّر إتمام العرض</h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تحميل التقرير</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
