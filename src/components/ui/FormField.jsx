import React, { useId } from 'react';
import { WarningCircle } from '@phosphor-icons/react';

function getFieldControlClasses({ error = false, mono = false, className = '' } = {}) {
    const hasCustomWidth = /\bw-(?:\[[^\]]+\]|\S+)/.test(className);
    const hasCustomHorizontalPadding = /\b(?:px-|pl-|pr-)/.test(className);
    return [
        'min-h-[44px] rounded-control bg-surface border py-2.5 text-on-surface placeholder:text-on-surface-subtle',
        hasCustomWidth ? '' : 'w-full',
        hasCustomHorizontalPadding ? '' : 'px-3.5',
        'transition-[border-color,box-shadow] duration-150 ease-state-change',
        'focus:outline-none focus:ring-2 focus:ring-offset-0',
        'disabled:bg-surface-recessed disabled:text-on-surface-subtle disabled:cursor-not-allowed',
        mono ? 'font-mono text-mono-md tabular-nums' : 'font-body text-body-sm',
        error
            ? 'border-status-occupied-dot focus:border-status-occupied-dot focus:ring-status-occupied-dot/20 focus-visible:ring-2 focus-visible:ring-status-occupied-dot'
            : 'border-hairline focus:border-primary focus:ring-primary/20 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2',
        className,
    ]
        .filter(Boolean)
        .join(' ');
}

export const FormInput = React.forwardRef(function FormInput(
    { error = false, mono = false, className = '', ...rest },
    ref
) {
    return (
        <input
            ref={ref}
            aria-invalid={rest['aria-invalid'] ?? (error ? 'true' : 'false')}
            className={getFieldControlClasses({ error: Boolean(error), mono, className })}
            {...rest}
        />
    );
});

export const FormSelect = React.forwardRef(function FormSelect(
    { error = false, mono = false, className = '', children, ...rest },
    ref
) {
    return (
        <select
            ref={ref}
            aria-invalid={rest['aria-invalid'] ?? (error ? 'true' : 'false')}
            className={getFieldControlClasses({ error: Boolean(error), mono, className })}
            {...rest}
        >
            {children}
        </select>
    );
});

export const FormTextarea = React.forwardRef(function FormTextarea(
    { error = false, mono = false, className = '', rows = 3, ...rest },
    ref
) {
    return (
        <textarea
            ref={ref}
            rows={rows}
            aria-invalid={rest['aria-invalid'] ?? (error ? 'true' : 'false')}
            className={getFieldControlClasses({
                error: Boolean(error),
                mono,
                className: `min-h-[96px] resize-y ${className}`.trim(),
            })}
            {...rest}
        />
    );
});

function mergeDescribedBy(...parts) {
    const tokens = parts
        .filter(Boolean)
        .flatMap((part) => String(part).trim().split(/\s+/))
        .filter(Boolean);
    if (tokens.length === 0) return undefined;
    return Array.from(new Set(tokens)).join(' ');
}

const CLONEABLE_CONTROL_TYPES = new Set([
    'input',
    'select',
    'textarea',
    FormInput,
    FormSelect,
    FormTextarea,
]);

export function FormField({
    id,
    label,
    required = false,
    helperText,
    error,
    className = '',
    labelAction = null,
    as = 'input',
    mono = false,
    inputClassName = '',
    inputProps = {},
    children,
}) {
    const generatedId = useId();
    const fieldId = id || `field-${generatedId}`;
    const helperId = `${fieldId}-helper`;
    const errorId = `${fieldId}-error`;
    const hasError = Boolean(error);

    const describedBy = mergeDescribedBy(
        helperText ? helperId : undefined,
        hasError ? errorId : undefined
    );

    const renderControl = () => {
        if (children !== undefined && children !== null) {
            if (React.isValidElement(children) && CLONEABLE_CONTROL_TYPES.has(children.type)) {
                const isCustomComponent =
                    children.type === FormInput ||
                    children.type === FormSelect ||
                    children.type === FormTextarea;

                const nextProps = {
                    id: children.props.id || fieldId,
                    required: children.props.required ?? required,
                    'aria-invalid': children.props['aria-invalid'] ?? (hasError ? 'true' : 'false'),
                    'aria-describedby': mergeDescribedBy(children.props['aria-describedby'], describedBy),
                };

                if (isCustomComponent && children.props.error === undefined) {
                    nextProps.error = hasError;
                }

                return React.cloneElement(children, nextProps);
            }
            return children;
        }

        const Tag = as === 'select' ? FormSelect : as === 'textarea' ? FormTextarea : FormInput;
        return (
            <Tag
                id={fieldId}
                required={required}
                error={hasError}
                mono={mono}
                aria-invalid={hasError ? 'true' : 'false'}
                aria-describedby={describedBy}
                className={inputClassName}
                {...inputProps}
            />
        );
    };

    return (
        <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
            {(label || labelAction) && (
                <div className="flex items-center justify-between gap-2">
                    {label && (
                        <label
                            htmlFor={fieldId}
                            className="font-label text-label-md text-on-surface-muted"
                        >
                            <span>{label}</span>
                            {required && (
                                <span
                                    aria-hidden="true"
                                    className="text-status-occupied-text ml-0.5 font-semibold"
                                >
                                    *
                                </span>
                            )}
                        </label>
                    )}
                    {labelAction}
                </div>
            )}

            {renderControl()}

            {helperText && !hasError && (
                <p id={helperId} className="font-body text-[13px] leading-[18px] text-on-surface-subtle">
                    {helperText}
                </p>
            )}

            {hasError && (
                <p
                    id={errorId}
                    className="font-body text-[13px] leading-[18px] text-status-occupied-text flex items-start gap-1.5"
                >
                    <WarningCircle
                        size={15}
                        weight="fill"
                        className="shrink-0 mt-[1.5px]"
                        aria-hidden="true"
                    />
                    <span>{error}</span>
                </p>
            )}
        </div>
    );
}

export default FormField;
