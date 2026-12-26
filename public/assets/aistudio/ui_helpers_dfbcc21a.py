"""Вспомогательные фильтры и виджеты для предотвращения случайного скролла и обрезания текста."""
from PyQt6.QtCore import QEvent, QObject, Qt
from PyQt6.QtWidgets import QWidget


class WheelGuard(QObject):
    """Блокирует изменение значения QSlider/QSpinBox/QComboBox колесом мыши без фокуса."""
    def eventFilter(self, obj: QObject, event: QEvent) -> bool:
        if event.type() == QEvent.Type.Wheel:
            if isinstance(obj, QWidget) and not obj.hasFocus():
                event.ignore()
                return True
        return super().eventFilter(obj, event)


_GUARD = None


def install_wheel_guard(widget: QWidget) -> None:
    global _GUARD
    if _GUARD is None:
        _GUARD = WheelGuard()
    widget.setFocusPolicy(Qt.FocusPolicy.StrongFocus)
    widget.installEventFilter(_GUARD)
