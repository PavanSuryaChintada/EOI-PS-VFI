import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Badge, Banner, Button, Checkbox, ProgressBar, RadioCards, Sheet, TextField } from '.'

describe('Button', () => {
  it('is a non-submitting button by default and handles clicks', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('btn', 'btn--secondary')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('applies the primary variant and does not fire when disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button variant="primary" disabled onClick={onClick}>
        Continue
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Continue' })
    expect(button).toHaveClass('btn--primary')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('TextField', () => {
  it('has a visible label and links help text', () => {
    render(<TextField label="Email address" help="We never share it." />)
    const input = screen.getByLabelText('Email address')
    expect(input).toHaveAccessibleDescription('We never share it.')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('marks the field invalid and describes it with the error text', () => {
    render(<TextField label="Email address" help="We never share it." error="Enter your email address." />)
    const input = screen.getByLabelText('Email address')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('We never share it. Enter your email address.')
    expect(screen.getByText('Enter your email address.')).toBeVisible()
  })
})

describe('RadioCards', () => {
  function Harness({ onPick }: { onPick: (v: string) => void }) {
    const [value, setValue] = useState<'student' | 'family' | null>(null)
    return (
      <RadioCards
        legend="Who are you?"
        name="situation"
        value={value}
        onChange={(v) => {
          setValue(v)
          onPick(v)
        }}
        options={[
          { value: 'student', title: 'Student', description: 'Studying at a university' },
          { value: 'family', title: 'Family with children' },
        ]}
      />
    )
  }

  it('is a labelled radio group and selects on click', async () => {
    const onPick = vi.fn()
    render(<Harness onPick={onPick} />)
    expect(screen.getByRole('group', { name: 'Who are you?' })).toBeInTheDocument()
    const student = screen.getByRole('radio', { name: 'Student' })
    expect(student).toHaveAccessibleDescription('Studying at a university')
    await userEvent.click(screen.getByText('Family with children'))
    expect(onPick).toHaveBeenCalledWith('family')
    expect(screen.getByRole('radio', { name: 'Family with children' })).toBeChecked()
    expect(student).not.toBeChecked()
  })

  it('works with the keyboard', async () => {
    const onPick = vi.fn()
    render(<Harness onPick={onPick} />)
    await userEvent.tab()
    await userEvent.keyboard(' ')
    expect(onPick).toHaveBeenCalledWith('student')
  })
})

describe('Checkbox', () => {
  it('toggles from its label', async () => {
    const onChange = vi.fn()
    render(<Checkbox label="High contrast" help="Darker text and borders" onChange={onChange} />)
    const box = screen.getByRole('checkbox', { name: 'High contrast' })
    expect(box).toHaveAccessibleDescription('Darker text and borders')
    await userEvent.click(screen.getByText('High contrast'))
    expect(onChange).toHaveBeenCalledOnce()
    expect(box).toBeChecked()
  })
})

describe('Sheet', () => {
  function Harness({ onClose }: { onClose: () => void }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Filters</Button>
        <Sheet
          open={open}
          title="Filter events"
          onClose={() => {
            setOpen(false)
            onClose()
          }}
        >
          <Checkbox label="Online" />
        </Sheet>
      </>
    )
  }

  it('opens as a named dialog and closes with the Close button', async () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }))
    const dialog = screen.getByRole('dialog', { name: 'Filter events' })
    expect(dialog).toHaveAttribute('open')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(dialog).not.toHaveAttribute('open')
  })

  it('closes with Escape', async () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Online' }))
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Banner and Badge', () => {
  it('uses role=alert for errors and role=status for info, with a text prefix', () => {
    render(
      <>
        <Banner tone="error">Could not save.</Banner>
        <Banner tone="info">Saved on this device.</Banner>
      </>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Error: Could not save.')
    expect(screen.getByRole('status')).toHaveTextContent('Information: Saved on this device.')
  })

  it('always shows text', () => {
    render(<Badge kind="official" />)
    expect(screen.getByText('Official')).toBeInTheDocument()
  })
})

describe('ProgressBar', () => {
  it('shows the label as text', () => {
    render(<ProgressBar value={4} max={12} label="4 of 12 tasks done" />)
    expect(screen.getByText('4 of 12 tasks done')).toBeInTheDocument()
  })
})
