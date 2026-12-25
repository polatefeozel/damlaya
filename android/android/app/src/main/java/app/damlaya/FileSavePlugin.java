package app.damlaya;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Copies a file from the app cache to a place the user picks in the system "save as" window. */
@CapacitorPlugin(name = "FileSave")
public class FileSavePlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name");
        if (name == null) {
            call.reject("name is required");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, name);
        try {
            startActivityForResult(call, intent, "picked");
        } catch (RuntimeException e) {
            call.reject("No save window", e);
        }
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri target = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || target == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        File source = new File(getContext().getCacheDir(), new File(call.getString("name")).getName());
        // Cloud folders can be slow, so the copy runs off the main thread.
        new Thread(() -> {
            try (InputStream in = new FileInputStream(source); OutputStream out = getContext().getContentResolver().openOutputStream(target, "wt")) {
                if (out == null) throw new IOException("Cannot open the chosen file");
                byte[] buffer = new byte[8192];
                for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
                out.flush();
            } catch (IOException | RuntimeException e) {
                call.reject("Could not save", new Exception(e));
                return;
            }
            call.resolve(new JSObject().put("saved", true));
        }).start();
    }
}
